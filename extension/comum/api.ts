import type { CtxOmni, Omni } from './omni';

export interface ErroServico {
  status: number;
  codigo: string;
  mensagem: string;
  /** Lista de problemas (ex.: campos para corrigir). */
  erros?: string[];
}

export type Api = <T>(caminho: string, opcoes?: { method?: string; body?: unknown; timeout?: number }) => Promise<T>;

/** Tópico em que o serviço manda o nonce do login. */
const TOPICO = 'canuma-auth';
const PRAZO_NONCE_MS = 10_000;

function erroDe(status: number | undefined, texto: string | undefined): ErroServico {
  const erro: ErroServico = { status: status ?? 0, codigo: '', mensagem: '' };
  try {
    const corpo = JSON.parse(texto ?? '');
    if (corpo?.erro) {
      erro.codigo = String(corpo.erro.codigo ?? '');
      erro.mensagem = String(corpo.erro.mensagem ?? '');
      if (Array.isArray(corpo.erros)) erro.erros = corpo.erros.map(String);
    }
  } catch {
    // corpo sem o formato padrão
  }
  return erro;
}

function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sha256Hex(texto: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Só vale mensagem que o SERVIDOR publicou (não a de outro usuário da instalação). */
function ehDoServidor(meta: unknown): boolean {
  const from = (meta as { from?: unknown } | null)?.from as Record<string, unknown> | undefined;
  return !!from && typeof from === 'object' && from.external === true && !('userId' in from);
}

/**
 * Cliente do canuma-servico. Toda chamada sai pelo omni.http.request (no servidor da Kentro; 30 por minuto).
 * Login sob demanda, sem segredo na extensão: o serviço manda um nonce pelo canal da instalação só para este
 * usuário, a extensão devolve e recebe um JWT que fica SÓ em memória. Um 401 refaz o login uma vez.
 */
export function criarApi(omni: Omni, ctx: CtxOmni): Api | null {
  const apiUrl = String(ctx.config?.api_url ?? '').trim().replace(/\/+$/, '');
  const userId = ctx.user?.id;
  const installId = ctx.contribution?.installId;
  const dominio = ctx.instance?.domain;
  if (!apiUrl || userId == null || installId == null || !dominio) return null;

  let token: string | null = null;
  let expiraEm = 0;
  let emCurso: Promise<void> | null = null;
  let pendente: { cid: string | null; caixa: { cid: string; nonce: string }[]; resolver: (n: string) => void } | null = null;

  // Assina na carga, antes de qualquer desafio, para não perder o nonce.
  try {
    omni.channel.subscribe(TOPICO, (payload, meta) => {
      if (!ehDoServidor(meta) || !pendente) return;
      const p = payload as { cid?: unknown; nonce?: unknown } | null;
      if (typeof p?.cid !== 'string' || typeof p?.nonce !== 'string') return;
      if (!pendente.cid) pendente.caixa.push({ cid: p.cid, nonce: p.nonce });
      else if (p.cid === pendente.cid) pendente.resolver(p.nonce);
    });
  } catch {
    // sem canal: o login falha com mensagem amigável
  }

  async function bruta<T>(caminho: string, opcoes: { method?: string; body?: unknown; timeout?: number; auth?: boolean } = {}): Promise<T> {
    const headers: Record<string, string> = { 'X-Kentro-Usuario-Nome': encodeURIComponent(String(ctx.user?.name ?? '')) };
    if (opcoes.auth !== false && token) headers.Authorization = `Bearer ${token}`;
    let body: string | undefined;
    if (opcoes.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(opcoes.body);
    }
    let resposta;
    try {
      resposta = await omni.http.request({ url: apiUrl + caminho, method: opcoes.method ?? 'GET', headers, body, timeout: opcoes.timeout ?? 30_000 });
    } catch (e) {
      const falha = e as { code?: string; status?: number; body?: string };
      if (falha?.code === 'http_error') throw erroDe(falha.status, falha.body);
      if (falha?.code === 'forbidden') throw { status: 403, codigo: 'forbidden_kentro', mensagem: '' } satisfies ErroServico;
      if (falha?.code === 'not_found') throw { status: 404, codigo: 'NAO_ENCONTRADO', mensagem: '' } satisfies ErroServico;
      throw { status: 0, codigo: falha?.code ?? '', mensagem: '' } satisfies ErroServico;
    }
    if (resposta && resposta.status >= 200 && resposta.status < 300) {
      return (resposta.body ? JSON.parse(resposta.body) : {}) as T;
    }
    throw erroDe(resposta?.status, resposta?.body);
  }

  async function desafio(tentativa: number): Promise<void> {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const clientNonce = base64url(bytes);
    let resolver!: (n: string) => void;
    const chegou = new Promise<string>((r) => (resolver = r));
    pendente = { cid: null, caixa: [], resolver };
    try {
      const { cid } = await bruta<{ cid: string }>('/auth/desafio', {
        method: 'POST',
        auth: false,
        body: { userId, installId, instanceDomain: dominio, clientNonceHash: await sha256Hex(clientNonce) },
      });
      pendente.cid = cid;
      pendente.caixa.filter((m) => m.cid === cid).forEach((m) => resolver(m.nonce));
      const nonce = await Promise.race([chegou, new Promise<null>((r) => setTimeout(() => r(null), PRAZO_NONCE_MS))]);
      if (!nonce) {
        // Única repetição automática: o nonce não chegou.
        if (tentativa < 2) return desafio(tentativa + 1);
        throw { status: 0, codigo: 'sem_nonce', mensagem: '' } satisfies ErroServico;
      }
      const r = await bruta<{ token: string; expiraEm: number }>('/auth/verificar', { method: 'POST', auth: false, body: { cid, nonce, clientNonce } });
      token = r.token;
      expiraEm = Date.now() + r.expiraEm * 1000;
    } finally {
      pendente = null;
    }
  }

  function garantirLogin(): Promise<void> {
    if (token && Date.now() < expiraEm - 60_000) return Promise.resolve();
    emCurso ??= desafio(1).finally(() => (emCurso = null));
    return emCurso;
  }

  return async <T>(caminho: string, opcoes: { method?: string; body?: unknown; timeout?: number } = {}): Promise<T> => {
    await garantirLogin();
    try {
      return await bruta<T>(caminho, opcoes);
    } catch (e) {
      if ((e as ErroServico)?.status === 401) {
        token = null;
        await garantirLogin();
        return bruta<T>(caminho, opcoes);
      }
      throw e;
    }
  };
}

/** Mensagem para a tela: nada técnico aparece para o atendente. */
export function mensagemDeErro(erro: unknown): string {
  const e = (erro ?? {}) as Partial<ErroServico>;
  if (e.codigo === 'sem_nonce') return 'Não foi possível confirmar seu acesso agora. Feche e abra de novo; se continuar, avise o suporte da Kentro.';
  if (e.codigo === 'forbidden_kentro') return 'A Kentro recusou a chamada ao serviço. Avise o suporte da Kentro.';
  if (e.codigo === 'rate_limited') return 'Muitas ações seguidas (a Kentro permite 30 por minuto). Aguarde um minuto.';
  if (e.codigo === 'timeout') return 'O serviço demorou demais para responder. Tente de novo em instantes.';
  // As mensagens do serviço são escritas para quem usa a tela.
  if (e.status && e.status >= 400 && e.mensagem) return e.mensagem;
  return 'Serviço indisponível no momento. Tente de novo em instantes.';
}
