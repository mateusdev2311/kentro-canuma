import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigApp, CONFIG_APP } from '../comum/config';
import { ErroApi } from '../comum/erros';
import { Fetch, FETCH } from '../comum/fetch';

interface RespostaRpc {
  id?: number;
  result?: { content?: { type: string; text?: string }[]; isError?: boolean };
  error?: { code: number; message: string };
}

/**
 * Cliente mínimo do servidor MCP da instância (JSON-RPC por HTTP, "streamable HTTP").
 * Só leitura do CRM para o painel de gestão: opportunities_list, opportunities_get e users_list.
 * A chave (KENTRO_MCP_CHAVE) vai no Authorization e nunca sai do servidor.
 */
@Injectable()
export class McpClient {
  private readonly logger = new Logger('MCP');
  private sessao: string | null = null;
  private iniciando: Promise<void> | null = null;
  private proximoId = 1;

  constructor(
    @Inject(CONFIG_APP) private readonly config: ConfigApp,
    @Inject(FETCH) private readonly fetch: Fetch,
  ) {}

  get configurado(): boolean {
    return !!this.config.kentro.mcpChave;
  }

  private async post(corpo: Record<string, unknown>): Promise<{ status: number; sessao: string | null; mensagens: RespostaRpc[] }> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      Authorization: `Bearer ${this.config.kentro.mcpChave}`,
    };
    if (this.sessao) headers['Mcp-Session-Id'] = this.sessao;
    const resposta = await this.fetch(this.config.kentro.mcpUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', ...corpo }),
      signal: AbortSignal.timeout(25_000),
    });
    const texto = await resposta.text();
    const tipo = resposta.headers.get('content-type') ?? '';
    const mensagens: RespostaRpc[] = [];
    if (tipo.includes('text/event-stream')) {
      for (const linha of texto.split(/\r?\n/)) {
        if (!linha.startsWith('data:')) continue;
        try {
          mensagens.push(JSON.parse(linha.slice(5).trim()));
        } catch {
          // evento sem JSON (ping)
        }
      }
    } else if (texto.trim()) {
      try {
        const corpoJson = JSON.parse(texto);
        mensagens.push(...(Array.isArray(corpoJson) ? corpoJson : [corpoJson]));
      } catch {
        // corpo não-JSON (ex.: erro do proxy)
      }
    }
    return { status: resposta.status, sessao: resposta.headers.get('mcp-session-id'), mensagens };
  }

  private async iniciar(): Promise<void> {
    this.sessao = null;
    const r = await this.post({
      id: this.proximoId++,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'canuma-servico', version: '0.1.0' } },
    });
    if (r.status === 401 || r.status === 403) throw new ErroApi(503, 'CRM_SEM_ACESSO', 'A chave de leitura do CRM foi recusada pela Kentro. Avise o suporte da Kentro.');
    if (r.status >= 400 || !r.mensagens.some((m) => m.result)) throw new ErroApi(503, 'CRM_INDISPONIVEL', 'O CRM da Kentro não respondeu. Tente de novo em instantes.');
    this.sessao = r.sessao;
    await this.post({ method: 'notifications/initialized' }).catch(() => undefined);
  }

  private garantirSessao(): Promise<void> {
    this.iniciando ??= this.iniciar().finally(() => (this.iniciando = null));
    return this.iniciando;
  }

  /** Chama uma ferramenta e devolve o resultado já interpretado (JSON quando o texto é JSON). */
  async ferramenta<T = unknown>(nome: string, args: Record<string, unknown>, tentativa = 1): Promise<T> {
    if (!this.configurado) throw new ErroApi(503, 'CRM_NAO_CONFIGURADO', 'A leitura do CRM ainda não foi configurada no serviço.');
    if (!this.sessao) await this.garantirSessao();
    const id = this.proximoId++;
    let r;
    try {
      r = await this.post({ id, method: 'tools/call', params: { name: nome, arguments: args } });
    } catch (erro) {
      this.logger.warn(`${nome}: ${erro instanceof Error ? erro.message : erro}`);
      throw new ErroApi(503, 'CRM_INDISPONIVEL', 'O CRM da Kentro não respondeu. Tente de novo em instantes.');
    }
    // Sessão vencida (o servidor reiniciou): abre outra uma vez.
    if ((r.status === 404 || r.status === 400) && tentativa === 1) {
      this.sessao = null;
      return this.ferramenta<T>(nome, args, 2);
    }
    if (r.status === 401 || r.status === 403) throw new ErroApi(503, 'CRM_SEM_ACESSO', 'A chave de leitura do CRM foi recusada pela Kentro. Avise o suporte da Kentro.');
    const msg = r.mensagens.find((m) => m.id === id) ?? r.mensagens.find((m) => m.result || m.error);
    if (!msg || msg.error || !msg.result) {
      this.logger.warn(`${nome}: resposta inesperada (HTTP ${r.status}${msg?.error ? `, ${msg.error.message}` : ''}).`);
      throw new ErroApi(503, 'CRM_INDISPONIVEL', 'O CRM da Kentro não respondeu como esperado. Tente de novo em instantes.');
    }
    const texto = (msg.result.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n');
    if (msg.result.isError) {
      this.logger.warn(`${nome}: a ferramenta devolveu erro: ${texto.slice(0, 200)}`);
      throw new ErroApi(503, 'CRM_INDISPONIVEL', 'O CRM da Kentro recusou a consulta. Tente de novo em instantes.');
    }
    try {
      return JSON.parse(texto) as T;
    } catch {
      return texto as T;
    }
  }
}
