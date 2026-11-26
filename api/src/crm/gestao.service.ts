import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ErroApi } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { FUNIS, nomeDaEtapa, USUARIOS_CONHECIDOS } from './canuma-crm';
import { McpClient } from './mcp.client';
import { calcularMetricas, Metricas, OportunidadeResumo } from './metricas';

const VALIDADE_CACHE_MS = 15 * 60_000;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

export interface Parada {
  id: number;
  titulo: string;
  etapa: string;
  dias: number;
  responsavel: string;
}

/** Roda `fn` sobre os itens com no máximo `n` chamadas ao mesmo tempo. */
async function emLotes<T, R>(itens: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const saida: R[] = new Array(itens.length);
  let proximo = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, itens.length) }, async () => {
      while (proximo < itens.length) {
        const i = proximo++;
        saida[i] = await fn(itens[i]);
      }
    }),
  );
  return saida;
}

@Injectable()
export class GestaoService {
  private usuariosCache: { em: number; mapa: Map<number, string> } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mcp: McpClient,
  ) {}

  private validarPeriodo(inicio: string, fim: string, funil: string): number[] {
    if (!DIA.test(inicio) || !DIA.test(fim) || inicio > fim) throw new ErroApi(400, 'PERIODO_INVALIDO', 'Período inválido.');
    const dias = (Date.parse(fim) - Date.parse(inicio)) / 86_400_000;
    if (dias > 366) throw new ErroApi(400, 'PERIODO_INVALIDO', 'Escolha um período de até 12 meses.');
    if (funil === 'todos') return FUNIS.map((f) => f.id);
    const id = Number(funil);
    if (!FUNIS.some((f) => f.id === id)) throw new ErroApi(400, 'FUNIL_INVALIDO', 'Funil inválido.');
    return [id];
  }

  /** Nomes dos usuários pelo CRM (1 hora de cache); sem o CRM, os conhecidos. */
  private async usuarios(): Promise<Map<number, string>> {
    if (this.usuariosCache && Date.now() - this.usuariosCache.em < 3_600_000) return this.usuariosCache.mapa;
    const mapa = new Map<number, string>(Object.entries(USUARIOS_CONHECIDOS).map(([k, v]) => [Number(k), v]));
    try {
      const r = await this.mcp.ferramenta<unknown>('users_list', {});
      const lista = Array.isArray(r) ? r : ((r as { users?: unknown[] })?.users ?? (r as { items?: unknown[] })?.items ?? []);
      for (const u of lista as { id?: number; name?: string; fullname?: string; nome?: string }[]) {
        const nome = u.fullname ?? u.name ?? u.nome;
        if (u.id != null && nome) mapa.set(Number(u.id), String(nome));
      }
    } catch {
      // fica com os conhecidos
    }
    this.usuariosCache = { em: Date.now(), mapa };
    return mapa;
  }

  private async oportunidades(funis: number[], inicio: string, fim: string, extra: Record<string, unknown> = {}): Promise<OportunidadeResumo[]> {
    const listas = await emLotes(funis, 3, (pipelineId) =>
      this.mcp.ferramenta<{ opportunities?: OportunidadeResumo[] }>('opportunities_list', {
        pipelineId,
        startDate: `${inicio}T00:00:00`,
        endDate: `${fim}T23:59:59`,
        dateRef: 0,
        ...extra,
      }),
    );
    // Uma oportunidade que mudou de funil aparece só no funil atual: não há duplicidade entre listas.
    return listas.flatMap((l) => (Array.isArray(l?.opportunities) ? l.opportunities : []));
  }

  async metricas(inicio: string, fim: string, funil: string, atualizar = false): Promise<Metricas & { calculadoEm: string; crm: boolean }> {
    const funis = this.validarPeriodo(inicio, fim, funil);
    const chave = `metricas:v1:${inicio}:${fim}:${funil}`;
    if (!atualizar) {
      const c = await this.prisma.metricasCache.findUnique({ where: { chave } });
      if (c && Date.now() - c.calculadoEm.getTime() < VALIDADE_CACHE_MS) {
        return { ...(c.resultado as unknown as Metricas), calculadoEm: c.calculadoEm.toISOString(), crm: true };
      }
    }

    const [ops, usuarios, orcs, modelos] = await Promise.all([
      this.mcp.configurado ? this.oportunidades(funis, inicio, fim) : Promise.resolve(null),
      this.usuarios(),
      this.prisma.orcamento.findMany({
        where: { criadoEm: { gte: new Date(`${inicio}T00:00:00-03:00`), lte: new Date(`${fim}T23:59:59.999-03:00`) } },
        select: { modeloId: true, valorCentavos: true, criadoEm: true },
      }),
      this.prisma.modelo.findMany({ select: { id: true, nome: true } }),
    ]);
    const nomes = new Map(modelos.map((m) => [m.id, m.nome]));
    const resultado = calcularMetricas(
      ops ?? [],
      orcs.map((o) => ({ ...o, modelo: nomes.get(o.modeloId) ?? o.modeloId })),
      { inicio, fim, funil },
      usuarios,
    );
    const calculadoEm = new Date();
    // Sem o CRM o resultado não vai para o cache: quando a chave for configurada, aparece na hora.
    if (ops) {
      const valor = resultado as unknown as Prisma.InputJsonValue;
      await this.prisma.metricasCache.upsert({ where: { chave }, create: { chave, resultado: valor, calculadoEm }, update: { resultado: valor, calculadoEm } });
    }
    return { ...resultado, calculadoEm: calculadoEm.toISOString(), crm: !!ops };
  }

  /**
   * Oportunidades abertas paradas na mesma etapa há mais de `minDias` (pelo stagebegintime do detalhe).
   * É a consulta mais pesada do painel (um detalhe por oportunidade aberta), por isso fica separada e com teto.
   */
  async paradas(funil: string, minDias = 3, limite = 120): Promise<{ itens: Parada[]; analisadas: number; total: number }> {
    const hoje = new Date();
    const fim = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(hoje);
    const inicio = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(hoje.getTime() - 365 * 86_400_000));
    const funis = this.validarPeriodo(inicio, fim, funil);
    const chave = `paradas:v1:${funil}:${minDias}`;
    const c = await this.prisma.metricasCache.findUnique({ where: { chave } });
    if (c && Date.now() - c.calculadoEm.getTime() < VALIDADE_CACHE_MS) return c.resultado as unknown as { itens: Parada[]; analisadas: number; total: number };

    // Filtra de novo por status: a lista não pode depender de a Kentro respeitar o filtro.
    const abertas = (await this.oportunidades(funis, inicio, fim, { status: 0 })).filter((o) => o.status === 0).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const amostra = abertas.slice(0, limite);
    const usuarios = await this.usuarios();
    const detalhes = await emLotes(amostra, 6, (o) =>
      this.mcp.ferramenta<{ stagebegintime?: number; fkStage?: number }>('opportunities_get', { id: o.id }).catch(() => null),
    );
    const agora = Date.now() / 1000;
    const itens: Parada[] = [];
    amostra.forEach((o, i) => {
      const inicioEtapa = detalhes[i]?.stagebegintime ?? Date.parse(o.createdAt) / 1000;
      const dias = Math.floor((agora - inicioEtapa) / 86_400);
      if (dias < minDias) return;
      itens.push({
        id: o.id,
        titulo: (o.title ?? '').trim() || `Oportunidade ${o.id}`,
        etapa: nomeDaEtapa(detalhes[i]?.fkStage ?? o.fkStage),
        dias,
        responsavel: o.responsableid ? usuarios.get(o.responsableid) ?? `Usuário ${o.responsableid}` : 'Sem responsável',
      });
    });
    itens.sort((a, b) => b.dias - a.dias);
    const resultado = { itens, analisadas: amostra.length, total: abertas.length };
    const valor = resultado as unknown as Prisma.InputJsonValue;
    await this.prisma.metricasCache.upsert({ where: { chave }, create: { chave, resultado: valor, calculadoEm: new Date() }, update: { resultado: valor, calculadoEm: new Date() } });
    return resultado;
  }

  async gravarLinhaBase(inicio: string, fim: string, usuarioId: string) {
    const m = await this.metricas(inicio, fim, 'todos', true);
    if (!m.crm) throw new ErroApi(503, 'CRM_NAO_CONFIGURADO', 'A linha de base precisa da leitura do CRM, que ainda não foi configurada.');
    const linha = await this.prisma.linhaBase.create({
      data: { inicio, fim, criadaPor: usuarioId, metricas: { cartoes: m.cartoes, funil: m.funil } as unknown as Prisma.InputJsonValue },
    });
    return this.formatarLinhaBase(linha);
  }

  async linhaBase() {
    const linha = await this.prisma.linhaBase.findFirst({ orderBy: { criadaEm: 'desc' } });
    return linha ? this.formatarLinhaBase(linha) : null;
  }

  private formatarLinhaBase(l: { id: number; criadaEm: Date; inicio: string; fim: string; metricas: Prisma.JsonValue }) {
    return { id: l.id, criadaEm: l.criadaEm.toISOString(), inicio: l.inicio, fim: l.fim, ...(l.metricas as object) };
  }
}
