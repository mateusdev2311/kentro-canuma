export interface Metricas {
  periodo: { inicio: string; fim: string; funil: string };
  crm: boolean;
  calculadoEm: string;
  cartoes: {
    leads: number;
    descartados: number;
    abertos: number;
    ganhos: number;
    perdidos: number;
    taxaGanho: number | null;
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

export interface LinhaBase {
  id: number;
  criadaEm: string;
  inicio: string;
  fim: string;
  cartoes: Metricas['cartoes'];
  funil: Metricas['funil'];
}

export interface Parada {
  id: number;
  titulo: string;
  etapa: string;
  dias: number;
  responsavel: string;
}

export interface Filtro {
  dias: number;
  funil: string;
}

export const FUNIS = [
  { id: 'todos', nome: 'Todos os funis' },
  { id: '1', nome: 'Qualificação' },
  { id: '4', nome: 'Reparos' },
  { id: '10', nome: 'Negociação' },
  { id: '2', nome: 'PUEA' },
  { id: '8', nome: 'Outros' },
];

const diaSp = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/** Últimos `dias` dias, terminando hoje (fuso de São Paulo). */
export function periodo(dias: number): { inicio: string; fim: string } {
  const agora = Date.now();
  return { inicio: diaSp.format(new Date(agora - (dias - 1) * 86_400_000)), fim: diaSp.format(new Date(agora)) };
}

/** Todos os dias do período, com zero onde não houve nada (o gráfico precisa da série completa). */
export function diasCompletos(inicio: string, fim: string, pontos: { dia: string; valor: number }[]): { dia: string; valor: number }[] {
  const mapa = new Map(pontos.map((p) => [p.dia, p.valor]));
  const saida: { dia: string; valor: number }[] = [];
  for (let t = Date.parse(`${inicio}T12:00:00Z`); t <= Date.parse(`${fim}T12:00:00Z`); t += 86_400_000) {
    const dia = new Date(t).toISOString().slice(0, 10);
    saida.push({ dia, valor: mapa.get(dia) ?? 0 });
  }
  return saida;
}
