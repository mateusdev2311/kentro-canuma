// Mapa do CRM da Canumã (lido pelo MCP Kentro Canumã em 26/11/2026). Se a Canumã criar etapa ou funil novo,
// é aqui que se encaixa na fase certa do painel.

export interface Funil {
  id: number;
  nome: string;
  etapas: Record<number, string>;
}

export const FUNIS: Funil[] = [
  {
    id: 1,
    nome: 'Qualificação',
    etapas: { 1: 'Lead', 41: 'Atendimento', 42: 'Atendimento Recuperado', 27: 'Proposta 1', 28: 'Proposta 2', 29: 'Proposta 3' },
  },
  {
    id: 2,
    nome: 'PUEA',
    etapas: {
      2: 'Lead',
      63: 'Atendimento',
      17: 'Apresentação',
      18: 'Visita Técnica',
      19: 'Negociação',
      20: 'Fechamento',
      24: 'Financeiro',
      55: 'Etapa 2',
      56: 'Etapa 3',
      57: 'Etapa 4',
    },
  },
  { id: 4, nome: 'Reparos', etapas: { 4: 'Lead', 15: 'Negociação', 45: 'Atendimento Recuperado', 36: 'Negociação 1', 37: 'Negociação 2', 38: 'Negociação 3' } },
  { id: 8, nome: 'Outros', etapas: { 21: 'Financeiro', 22: 'Problemas Técnicos', 54: 'Retorno de Garantia' } },
  { id: 10, nome: 'Negociação', etapas: { 58: 'Negociação', 59: 'Atendimento Recuperado', 60: 'Negociação 1', 61: 'Negociação 2', 62: 'Negociação 3' } },
];

/** Fases do funil comercial do painel, na ordem. Ganho é o status da oportunidade, não uma etapa. */
export const FASES = ['Lead', 'Atendimento', 'Proposta', 'Negociação', 'Ganho'] as const;
export type Fase = (typeof FASES)[number];

/** Etapa → fase. Etapas fora daqui (Outros, Financeiro do PUEA…) não entram no funil comercial. */
export const FASE_DA_ETAPA: Record<number, Fase> = {
  1: 'Lead',
  2: 'Lead',
  4: 'Lead',
  41: 'Atendimento',
  42: 'Atendimento',
  45: 'Atendimento',
  63: 'Atendimento',
  27: 'Proposta',
  28: 'Proposta',
  29: 'Proposta',
  17: 'Proposta',
  18: 'Proposta',
  15: 'Negociação',
  36: 'Negociação',
  37: 'Negociação',
  38: 'Negociação',
  19: 'Negociação',
  20: 'Negociação',
  58: 'Negociação',
  59: 'Negociação',
  60: 'Negociação',
  61: 'Negociação',
  62: 'Negociação',
};

export const ORIGENS: Record<number, string> = {
  0: 'Sem origem',
  1: 'Instagram',
  2: 'Google',
  3: 'Facebook',
  4: 'Landing Page',
  5: 'Site',
  6: 'Indicação',
  7: 'Já é cliente',
  8: 'Garantia dos Serviços',
  9: 'Financeiro',
  10: 'Spam',
  11: 'EMAIL MKT',
  12: 'E-mail Marketing',
  13: 'Lista de Transmissão',
};

/** Usuários conhecidos (usados se a lista do CRM não vier). */
export const USUARIOS_CONHECIDOS: Record<number, string> = {
  1: 'Administrador',
  512: 'Vanessa Carotti',
  514: 'Valéria Teodoro',
};

/** Perdas que não são lead de verdade: saem da base das taxas. */
export const MOTIVOS_INVALIDOS = new Set(['Cliente duplicado', 'Spam', 'Lista de Transmissão']);

export const nomeDaEtapa = (etapaId: number): string => {
  for (const f of FUNIS) if (f.etapas[etapaId]) return `${f.nome} › ${f.etapas[etapaId]}`;
  return `Etapa ${etapaId}`;
};
