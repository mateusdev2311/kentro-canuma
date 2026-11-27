// Só a parte do SDK injetado pela Kentro que as extensões da Canumã usam.
// Referência completa: ../../kentro-shop/docs/kentro/sdk-omni-referencia.md

export interface UsuarioOmni {
  id?: number;
  name?: string;
  type?: number;
  permissions?: { isAdmin?: boolean; isSupervisor?: boolean };
}

/** Contexto do handshake (omni.ready). */
export interface CtxOmni {
  config?: Record<string, unknown>;
  user?: UsuarioOmni;
  instance?: { name?: string; domain?: string };
  contribution?: { id?: string; installId?: number | string };
  /** Parâmetros entregues à contribuição (ex.: openContribution). */
  params?: Record<string, unknown>;
}

export interface ChatOmni {
  id: number;
  queueId?: number | null;
  userId?: number | null;
  contactId?: number | null;
  contact?: { name?: string; phone?: string } | null;
}

/** Oportunidade normalizada do crm.get. */
export interface OportunidadeOmni {
  id: number;
  title?: string;
  pipelineId?: number;
  stageId?: number;
  value?: number;
  mainPhone?: string;
  mainMail?: string;
  status?: number;
  contactIds?: number[] | null;
}

export interface PainelChatOmni {
  available?: boolean;
  opportunityId?: number | null;
  opportunities?: { id: number; title?: string; pipelineId?: number; stageId?: number; status?: number }[];
  contactId?: number | null;
}

export interface RespostaHttp {
  status: number;
  headers?: Record<string, string>;
  body?: string;
}

export interface Omni {
  ready(cb: (ctx: CtxOmni) => void): unknown;
  on(evento: string, cb: (payload: never) => void): unknown;
  http: {
    request(opts: { url: string; method?: string; headers?: Record<string, string>; body?: string; timeout?: number }): Promise<RespostaHttp>;
  };
  channel: {
    subscribe(topico: string, cb: (payload: unknown, meta: unknown) => void): unknown;
  };
  chats: {
    getSelected(): Promise<ChatOmni | null>;
    sendMessage(chatId: number, payload: { text?: string; fileUrl?: string; fileName?: string }): Promise<{ sent: boolean; id?: unknown }>;
  };
  chatPanel?: {
    get(): Promise<PainelChatOmni>;
  };
  crm: {
    get(id: number): Promise<OportunidadeOmni>;
    update(id: number, campos: Record<string, unknown>, opts?: { silent?: boolean }): Promise<unknown>;
  };
  data?: {
    request(recurso: string, verbo: string, payload?: unknown): Promise<unknown>;
  };
  ui: {
    toast(msg: string, tipo?: 'success' | 'error' | 'info' | 'warn'): Promise<unknown>;
    confirm(opts: { title?: string; message: string; okLabel?: string; cancelLabel?: string }): Promise<{ confirmed: boolean }>;
    close?(): Promise<unknown>;
    /** Página de outro site (origem em embedOrigins) num diálogo do sistema, fora do iframe da extensão. */
    openEmbed?(opts: { url: string; size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'; title?: string }): Promise<{ opened: boolean }>;
    /** Ajusta a altura do container (painel lateral); ignorado nos lugares de altura fixa. */
    resize?(altura: number): Promise<unknown>;
  };
  session?: {
    getUser(): Promise<{ id?: number; name?: string; type?: number; email?: string }>;
  };
  storage: {
    get(chave: string): Promise<unknown>;
    set(chave: string, valor: unknown): Promise<unknown>;
    remove(chave: string): Promise<unknown>;
  };
}

/** O SDK chega como global `omni` antes do script da extensão. */
export function sdk(): Omni {
  const omni = (globalThis as { omni?: Omni }).omni;
  if (!omni) throw new Error('O SDK da Kentro (omni) não foi carregado.');
  return omni;
}

/** Aviso flutuante da Kentro, sem derrubar a tela se o host recusar. */
export function avisar(texto: string, tipo: 'success' | 'error' | 'info' = 'success'): void {
  Promise.resolve()
    .then(() => sdk().ui.toast(texto, tipo))
    .catch(() => {});
}
