import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ErroApi } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { MODELOS_INICIAIS } from './modelos-iniciais';
import { ConteudoModelo } from './tipos';
import { validarConteudo } from './validar';

export interface ModeloAtual {
  id: string;
  sigla: string;
  nome: string;
  tipo: string;
  ordem: number;
  ativo: boolean;
  /** Modelo original da Canumã (texto literal do .docx): não se edita, se cria um novo a partir dele. */
  original: boolean;
  versao: number;
  conteudo: ConteudoModelo;
  atualizadoEm: string;
}

const ORIGINAIS = new Set(MODELOS_INICIAIS.map((m) => m.id));

/** JSON com as chaves em ordem: o Postgres (jsonb) devolve os objetos com as chaves reordenadas. */
function canonico(valor: unknown): string {
  return JSON.stringify(valor, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v,
  );
}

/** "Conta Alta — Residencial 2" → "conta-alta-residencial-2". */
function slug(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'modelo'
  );
}

@Injectable()
export class ModelosService implements OnModuleInit {
  private readonly logger = new Logger('Modelos');

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    await this.carregarIniciais();
  }

  /**
   * Carga dos modelos da Canumã (texto literal dos .docx):
   * - modelo que ainda não existe entra com a versão 1;
   * - modelo que NINGUÉM editou pela Gestão (versão atual gravada pela carga) recebe uma versão nova se o texto
   *   da carga mudou — é assim que uma correção da transcrição chega ao serviço já no ar;
   * - modelo editado por um administrador NUNCA é sobrescrito.
   * Devolve quantos modelos foram criados ou atualizados.
   */
  async carregarIniciais(): Promise<number> {
    let mexidos = 0;
    for (const [ordem, m] of MODELOS_INICIAIS.entries()) {
      const conteudo = m.conteudo as unknown as Prisma.InputJsonValue;
      const existente = await this.prisma.modelo.findUnique({ where: { id: m.id } });
      if (existente?.excluidoEm) continue; // excluído na Gestão: não volta sozinho
      if (!existente) {
        await this.prisma.$transaction([
          this.prisma.modelo.create({ data: { id: m.id, sigla: m.sigla, nome: m.nome, tipo: m.tipo, ordem, versaoAtual: 1 } }),
          this.prisma.modeloVersao.create({ data: { modeloId: m.id, versao: 1, conteudo } }),
        ]);
        mexidos++;
        continue;
      }
      const atual = await this.prisma.modeloVersao.findUnique({ where: { modeloId_versao: { modeloId: m.id, versao: existente.versaoAtual } } });
      if (!atual || atual.criadoPor != null) continue; // editado na Gestão: é da Canumã agora
      const mesmoTexto = canonico(atual.conteudo) === canonico(m.conteudo);
      if (mesmoTexto && existente.nome === m.nome && existente.sigla === m.sigla && existente.ordem === ordem) continue;
      await this.prisma.$transaction(async (tx) => {
        let versaoAtual = existente.versaoAtual;
        if (!mesmoTexto) {
          const ultima = await tx.modeloVersao.aggregate({ where: { modeloId: m.id }, _max: { versao: true } });
          versaoAtual = (ultima._max.versao ?? 0) + 1;
          await tx.modeloVersao.create({ data: { modeloId: m.id, versao: versaoAtual, conteudo } });
        }
        await tx.modelo.update({ where: { id: m.id }, data: { versaoAtual, nome: m.nome, sigla: m.sigla, ordem } });
      });
      mexidos++;
    }
    if (mexidos) this.logger.log(`${mexidos} modelo(s) carregado(s) ou atualizado(s) com o texto original.`);
    return mexidos;
  }

  async listar(incluirInativos = false): Promise<ModeloAtual[]> {
    const modelos = await this.prisma.modelo.findMany({
      where: incluirInativos ? { excluidoEm: null } : { ativo: true, excluidoEm: null },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
    const versoes = await this.prisma.modeloVersao.findMany({
      where: { OR: modelos.map((m) => ({ modeloId: m.id, versao: m.versaoAtual })) },
    });
    const porId = new Map(versoes.map((v) => [v.modeloId, v]));
    return modelos.map((m) => ({
      id: m.id,
      sigla: m.sigla,
      nome: m.nome,
      tipo: m.tipo,
      ordem: m.ordem,
      ativo: m.ativo,
      original: ORIGINAIS.has(m.id),
      versao: m.versaoAtual,
      conteudo: porId.get(m.id)!.conteudo as unknown as ConteudoModelo,
      atualizadoEm: m.atualizadoEm.toISOString(),
    }));
  }

  /** Modelo na versão em uso (o orçamento sempre sai da versão atual). */
  async atual(id: string): Promise<ModeloAtual> {
    const m = await this.prisma.modelo.findUnique({ where: { id } });
    if (!m || !m.ativo || m.excluidoEm) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo de orçamento não encontrado. Atualize a tela.');
    const v = await this.prisma.modeloVersao.findUniqueOrThrow({ where: { modeloId_versao: { modeloId: id, versao: m.versaoAtual } } });
    return {
      id: m.id,
      sigla: m.sigla,
      nome: m.nome,
      tipo: m.tipo,
      ordem: m.ordem,
      ativo: m.ativo,
      original: ORIGINAIS.has(m.id),
      versao: m.versaoAtual,
      conteudo: v.conteudo as unknown as ConteudoModelo,
      atualizadoEm: m.atualizadoEm.toISOString(),
    };
  }

  /** Grava uma versão nova (a anterior continua guardada, e os orçamentos antigos apontam para ela). */
  async salvar(id: string, dados: { nome?: string; sigla?: string; ativo?: boolean; conteudo?: unknown }, usuarioId: string) {
    const m = await this.prisma.modelo.findUnique({ where: { id } });
    if (!m || m.excluidoEm) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo não encontrado.');
    // Os originais da Canumã ficam como estão: só dá para esconder ou mostrar aos atendentes.
    if (ORIGINAIS.has(id) && (dados.conteudo !== undefined || dados.nome !== undefined || dados.sigla !== undefined)) {
      throw new ErroApi(409, 'MODELO_ORIGINAL', 'Este é um modelo original da Canumã e não é alterado. Para mudar o texto, crie um novo modelo a partir dele.');
    }
    if (dados.conteudo !== undefined) {
      const erros = validarConteudo(dados.conteudo);
      if (erros.length) throw new ErroApi(400, 'MODELO_INVALIDO', 'O modelo tem campos para corrigir.', { erros });
    }
    const nome = dados.nome?.trim();
    const sigla = dados.sigla?.trim();
    if (nome !== undefined && (!nome || nome.length > 80)) throw new ErroApi(400, 'MODELO_INVALIDO', 'Nome do modelo: 1 a 80 caracteres.');
    if (sigla !== undefined && (!sigla || sigla.length > 12)) throw new ErroApi(400, 'MODELO_INVALIDO', 'Sigla: 1 a 12 caracteres.');

    await this.prisma.$transaction(async (tx) => {
      let versaoAtual = m.versaoAtual;
      if (dados.conteudo !== undefined) {
        const ultima = await tx.modeloVersao.aggregate({ where: { modeloId: id }, _max: { versao: true } });
        versaoAtual = (ultima._max.versao ?? 0) + 1;
        await tx.modeloVersao.create({
          data: { modeloId: id, versao: versaoAtual, conteudo: dados.conteudo as Prisma.InputJsonValue, criadoPor: usuarioId },
        });
      }
      await tx.modelo.update({
        where: { id },
        data: { versaoAtual, ...(nome !== undefined && { nome }), ...(sigla !== undefined && { sigla }), ...(dados.ativo !== undefined && { ativo: dados.ativo }) },
      });
    });
    const [salvo] = (await this.listar(true)).filter((x) => x.id === id);
    return salvo;
  }

  /** Modelo novo a partir de outro (original ou não): copia o texto da versão atual e começa na versão 1. */
  async criar(dados: { baseId: string; nome: string; sigla: string }, usuarioId: string): Promise<ModeloAtual> {
    const nome = dados.nome.trim();
    const sigla = dados.sigla.trim();
    if (!nome || nome.length > 80) throw new ErroApi(400, 'MODELO_INVALIDO', 'Nome do modelo: 1 a 80 caracteres.');
    if (!sigla || sigla.length > 12) throw new ErroApi(400, 'MODELO_INVALIDO', 'Sigla: 1 a 12 caracteres.');
    const base = await this.prisma.modelo.findUnique({ where: { id: dados.baseId } });
    if (!base || base.excluidoEm) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo de origem não encontrado.');
    if (await this.prisma.modelo.findFirst({ where: { nome: { equals: nome, mode: 'insensitive' }, excluidoEm: null }, select: { id: true } })) {
      throw new ErroApi(409, 'NOME_REPETIDO', 'Já existe um modelo com este nome.');
    }
    const versaoBase = await this.prisma.modeloVersao.findUniqueOrThrow({ where: { modeloId_versao: { modeloId: base.id, versao: base.versaoAtual } } });

    let id = slug(nome);
    for (let i = 2; await this.prisma.modelo.findUnique({ where: { id }, select: { id: true } }); i++) id = `${slug(nome).slice(0, 36)}-${i}`;
    const { _max } = await this.prisma.modelo.aggregate({ _max: { ordem: true } });
    await this.prisma.$transaction([
      this.prisma.modelo.create({ data: { id, sigla, nome, tipo: base.tipo, ordem: (_max.ordem ?? 0) + 1, versaoAtual: 1 } }),
      this.prisma.modeloVersao.create({ data: { modeloId: id, versao: 1, conteudo: versaoBase.conteudo as Prisma.InputJsonValue, criadoPor: usuarioId } }),
    ]);
    this.logger.log(`Modelo ${id} criado a partir de ${base.id} pelo usuário ${usuarioId}.`);
    return this.atual(id);
  }

  /**
   * Exclui o modelo (original ou criado na Gestão): some da Gestão e dos atendentes. O registro e as versões
   * ficam guardados — os orçamentos já gerados continuam com o PDF e o nome do modelo, e um original excluído
   * não é recriado pela carga.
   */
  async excluir(id: string, usuarioId: string): Promise<void> {
    const m = await this.prisma.modelo.findUnique({ where: { id }, select: { excluidoEm: true } });
    if (!m || m.excluidoEm) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo não encontrado.');
    await this.prisma.modelo.update({ where: { id }, data: { excluidoEm: new Date(), excluidoPor: usuarioId, ativo: false } });
    this.logger.warn(`Modelo ${id}${ORIGINAIS.has(id) ? ' (original)' : ''} excluído pelo usuário ${usuarioId}.`);
  }

  async versoes(id: string) {
    const lista = await this.prisma.modeloVersao.findMany({
      where: { modeloId: id },
      orderBy: { versao: 'desc' },
      select: { versao: true, criadoEm: true, criadoPor: true },
    });
    return lista.map((v) => ({ versao: v.versao, criadoEm: v.criadoEm.toISOString(), criadoPor: v.criadoPor }));
  }
}
