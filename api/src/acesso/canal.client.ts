import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigApp, CONFIG_APP, Instalacao } from '../comum/config';
import { Fetch, FETCH } from '../comum/fetch';

/**
 * Publicação no canal de uma instalação da Kentro (o mesmo relay que o omni.channel usa).
 * POST https://{instancia}/api/extensions/{installId}/channel, Bearer = token de publicação da instalação.
 * A mensagem chega SÓ às telas do usuário alvo que estão com a extensão aberta, com meta.from.external = true.
 */
@Injectable()
export class CanalClient {
  private readonly logger = new Logger('Canal');

  constructor(
    @Inject(CONFIG_APP) private readonly config: ConfigApp,
    @Inject(FETCH) private readonly fetch: Fetch,
  ) {}

  /** true se a Kentro aceitou. Nunca registra o conteúdo (leva o nonce). */
  async publicar(instalacao: Instalacao, topico: string, payload: unknown, destino: string): Promise<boolean> {
    const url = `https://${this.config.kentro.dominio}/api/extensions/${encodeURIComponent(instalacao.id)}/channel`;
    try {
      const resposta = await this.fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${instalacao.tokenCanal}` },
        body: JSON.stringify({ topic: topico, payload, to: destino }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!resposta.ok) {
        this.logger.warn(`A Kentro recusou a publicação no canal da instalação ${instalacao.id}: HTTP ${resposta.status}.`);
        return false;
      }
      return true;
    } catch (erro) {
      this.logger.warn(`Falha ao publicar no canal da instalação ${instalacao.id}: ${erro instanceof Error ? erro.message : erro}`);
      return false;
    }
  }
}
