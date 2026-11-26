import { FASE_DA_ETAPA, FASES, MOTIVOS_INVALIDOS, ORIGENS } from './canuma-crm';

/** Oportunidade como opportunities_list devolve (formato resumido). */
export interface OportunidadeResumo {
  id: number;
  title: string;
  value: number;
  origin: number;
  fkPipeline: number;
  fkStage: number;
  /** 0 aberta, 1 ganha, 2 perdida, 4 congelada. */
  status: number;
  responsableid: number;
  closereason?: string | null;
  closevalue?: number;
  createdAt: string;
}

export interface OrcamentoResumo {
  modeloId: string;
  modelo: string;
  valorCentavos: number;
  criadoEm: Date;
}

export interface Metricas {
  periodo: { inicio: string; fim: string; funil: string };
  cartoes: {
    leads: number;
    /** Duplicados, spam e listas de transmissão: fora da base das taxas. */
    descartados: number;
    abertos: number;
    ganhos: number;
    perdidos: number;
    taxaGanho: number | null;
    /** Perdidos ainda em Lead ou Atendimento, sobre os leads (referência da Canumã: ~50%). */
    perdaNaQualificacao: number | null;
    orcamentos: number;
    valorOrcadoCentavos: number;
  };
  funil: { fase: string; quantidade: number; passagem: number | null }[];
  leadsPorDia: { dia: string; valor: number }[];
  origens: { rotulo: string; valor: number; ganhos: number }[];
  motivosPerda: { rotulo: string; valor: number }[];
  responsaveis: { id: number; nome: string; leads: number; ganhos: number; perdidos: number; abertos: number }[];
  orcamentosPorModelo: { rotulo: string; valor: number; valorCentavos: number }[];
  orcamentosPorDia: { dia: string; valor: number }[];
}

const diaSp = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });
const dia = (d: Date | string) => diaSp.format(typeof d === 'string' ? new Date(d) : d);
const taxa = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
/** Maior primeiro; empate em ordem alfabética (a tela não "pula" de um cálculo para o outro). */
const ranking = <T extends { valor: number; rotulo: string }>(a: T, b: T) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo, 'pt-BR');

function contar<T>(itens: T[], chave: (x: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const i of itens) {
    const k = chave(i);
    mapa.set(k, [...(mapa.get(k) ?? []), i]);
  }
  return mapa;
}

/** Até onde a oportunidade chegou: fase da etapa atual (ou da etapa em que foi perdida); ganha = última fase. */
function indiceDaFase(o: OportunidadeResumo): number {
  if (o.status === 1) return FASES.length - 1;
  const fase = FASE_DA_ETAPA[o.fkStage];
  return fase ? FASES.indexOf(fase) : -1;
}

/**
 * Métricas do período a partir das oportunidades CRIADAS no período e dos orçamentos gerados pela extensão.
 * O funil é "até onde cada lead chegou" pela etapa atual ou a de fechamento (a Kentro não devolve o histórico
 * de etapas no relatório): é uma leitura conservadora, que não conta quem pulou etapas para trás.
 */
export function calcularMetricas(
  ops: OportunidadeResumo[],
  orcamentos: OrcamentoResumo[],
  periodo: { inicio: string; fim: string; funil: string },
  usuarios: Map<number, string>,
): Metricas {
  const descartados = ops.filter((o) => o.status === 2 && MOTIVOS_INVALIDOS.has((o.closereason ?? '').trim()));
  const validos = ops.filter((o) => !descartados.includes(o));
  const ganhos = validos.filter((o) => o.status === 1).length;
  const perdidos = validos.filter((o) => o.status === 2);
  const abertos = validos.filter((o) => o.status === 0 || o.status === 4).length;
  const perdaQualif = perdidos.filter((o) => indiceDaFase(o) <= FASES.indexOf('Atendimento')).length;

  const comercial = validos.filter((o) => indiceDaFase(o) >= 0);
  const funil = FASES.map((fase, i) => {
    const quantidade = comercial.filter((o) => indiceDaFase(o) >= i).length;
    return { fase, quantidade, passagem: null as number | null };
  });
  funil.forEach((f, i) => (f.passagem = i === 0 ? null : taxa(f.quantidade, funil[i - 1].quantidade)));

  const porDia = contar(validos, (o) => dia(o.createdAt));
  const origens = [...contar(validos, (o) => ORIGENS[o.origin] ?? `Origem ${o.origin}`)]
    .map(([rotulo, lista]) => ({ rotulo, valor: lista.length, ganhos: lista.filter((o) => o.status === 1).length }))
    .sort(ranking);
  const motivosPerda = [...contar(ops.filter((o) => o.status === 2), (o) => (o.closereason ?? '').trim() || 'Sem motivo informado')]
    .map(([rotulo, lista]) => ({ rotulo, valor: lista.length }))
    .sort(ranking);
  const responsaveis = [...contar(validos, (o) => String(o.responsableid ?? 0))]
    .map(([id, lista]) => ({
      id: Number(id),
      nome: Number(id) ? usuarios.get(Number(id)) ?? `Usuário ${id}` : 'Sem responsável',
      leads: lista.length,
      ganhos: lista.filter((o) => o.status === 1).length,
      perdidos: lista.filter((o) => o.status === 2).length,
      abertos: lista.filter((o) => o.status === 0 || o.status === 4).length,
    }))
    .sort((a, b) => b.leads - a.leads || a.nome.localeCompare(b.nome, 'pt-BR'));

  const orcPorModelo = [...contar(orcamentos, (o) => o.modelo)]
    .map(([rotulo, lista]) => ({ rotulo, valor: lista.length, valorCentavos: lista.reduce((s, o) => s + o.valorCentavos, 0) }))
    .sort(ranking);
  const orcPorDia = contar(orcamentos, (o) => dia(o.criadoEm));

  return {
    periodo,
    cartoes: {
      leads: validos.length,
      descartados: descartados.length,
      abertos,
      ganhos,
      perdidos: perdidos.length,
      taxaGanho: taxa(ganhos, validos.length),
      perdaNaQualificacao: taxa(perdaQualif, validos.length),
      orcamentos: orcamentos.length,
      valorOrcadoCentavos: orcamentos.reduce((s, o) => s + o.valorCentavos, 0),
    },
    funil,
    leadsPorDia: [...porDia].map(([d, l]) => ({ dia: d, valor: l.length })).sort((a, b) => a.dia.localeCompare(b.dia)),
    origens,
    motivosPerda,
    responsaveis,
    orcamentosPorModelo: orcPorModelo,
    orcamentosPorDia: [...orcPorDia].map(([d, l]) => ({ dia: d, valor: l.length })).sort((a, b) => a.dia.localeCompare(b.dia)),
  };
}
