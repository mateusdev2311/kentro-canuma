import * as path from 'node:path';

export const CONFIG_APP = Symbol('CONFIG_APP');

export type Papel = 'atendente' | 'admin';

/** Uma instalação de extensão na Canumã. O papel vem da instalação: a de Gestão só é entregue a administradores. */
export interface Instalacao {
  id: string;
  /** Token de publicação no canal da instalação. Só no servidor. */
  tokenCanal: string;
  papel: Papel;
}

export interface ConfigApp {
  porta: number;
  databaseUrl: string;
  urlPublica: string;
  dirExtensao: string;
  /** Pasta com o papel timbrado do PDF. */
  dirAssets: string;
  jwtSegredo: string;
  kentro: {
    /** Domínio da instância, ex.: canuma.atenderbem.com. */
    dominio: string;
    instalacoes: Instalacao[];
    mcpUrl: string;
    /** Chave do MCP da instância (leitura do CRM para o painel). Vazia = painel sem funil. */
    mcpChave: string;
  };
  assinatura: {
    telefones: string;
    emailPadrao: string;
    /** E-mail comercial de cada atendente (id do usuário da Kentro → e-mail). */
    emails: Record<string, string>;
  };
}

const OBRIGATORIAS = ['DATABASE_URL', 'URL_PUBLICA', 'JWT_SEGREDO'] as const;

/** Painéis de VPS às vezes gravam as aspas junto com o valor. */
const limpar = (v: string | undefined) => (v ?? '').trim().replace(/^["']|["']$/g, '').trim();

function lerEmails(bruto: string): Record<string, string> {
  if (!bruto) return {};
  try {
    const obj = JSON.parse(bruto) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => typeof v === 'string' && v.includes('@')).map(([k, v]) => [k, String(v)]));
  } catch {
    throw new Error('EMAILS_ATENDENTES precisa ser um JSON como {"514":"comercial1@canuma.com.br"}.');
  }
}

export function lerConfig(env: NodeJS.ProcessEnv): ConfigApp {
  const ausentes = OBRIGATORIAS.filter((nome) => !limpar(env[nome]));
  if (ausentes.length > 0) {
    throw new Error(`Variáveis de ambiente obrigatórias ausentes: ${ausentes.join(', ')}.`);
  }
  const jwtSegredo = limpar(env.JWT_SEGREDO);
  if (jwtSegredo.length < 32) throw new Error('JWT_SEGREDO precisa ter pelo menos 32 caracteres.');

  const dominio = limpar(env.KENTRO_DOMINIO || 'canuma.atenderbem.com')
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
    .toLowerCase();
  const instalacoes: Instalacao[] = [];
  const orc = limpar(env.INSTALACAO_ORCAMENTOS_ID);
  if (orc) instalacoes.push({ id: orc, tokenCanal: limpar(env.CANAL_TOKEN_ORCAMENTOS), papel: 'atendente' });
  const ges = limpar(env.INSTALACAO_GESTAO_ID);
  if (ges) instalacoes.push({ id: ges, tokenCanal: limpar(env.CANAL_TOKEN_GESTAO), papel: 'admin' });

  // No build, este arquivo fica em dist/comum; extensao/ e assets/ ficam em dist/.
  const dist = path.join(__dirname, '..');
  return {
    porta: Number(env.PORTA || env.PORT || 3000),
    databaseUrl: limpar(env.DATABASE_URL),
    urlPublica: limpar(env.URL_PUBLICA).replace(/\/+$/, ''),
    dirExtensao: env.DIR_EXTENSAO || path.join(dist, 'extensao'),
    dirAssets: env.DIR_ASSETS || path.join(dist, 'assets'),
    jwtSegredo,
    kentro: {
      dominio,
      instalacoes,
      mcpUrl: limpar(env.KENTRO_MCP_URL) || `https://${dominio}/mcp`,
      mcpChave: limpar(env.KENTRO_MCP_CHAVE),
    },
    assinatura: {
      telefones: limpar(env.ASSINATURA_TELEFONES) || '(11) 94373-7770 · (19) 99830-1179',
      emailPadrao: limpar(env.EMAIL_PADRAO) || 'comercial1@canuma.com.br',
      emails: lerEmails(limpar(env.EMAILS_ATENDENTES)),
    },
  };
}
