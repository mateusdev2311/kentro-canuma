import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigApp, CONFIG_APP, Papel } from '../comum/config';
import { compararSeguro } from '../comum/cripto';
import { ErroApi } from '../comum/erros';
import { CanalClient } from './canal.client';
import { emitirJwt } from './jwt';

/** Tópico do canal em que o nonce chega à extensão. */
export const TOPICO_AUTH = 'canuma-auth';
const VALIDADE_DESAFIO_MS = 60_000;
const VALIDADE_SESSAO_S = 8 * 60 * 60;
const DESAFIOS_POR_MINUTO = 6;

interface Desafio {
  cid: string;
  nonce: string;
  clientNonceHash: string;
  userId: string;
  instalacaoId: string;
  papel: Papel;
  expiraEm: number;
}

export interface PedidoDesafio {
  userId: string;
  installId: string;
  instanceDomain: string;
  clientNonceHash: string;
}

export interface Sessao {
  token: string;
  expiraEm: number;
  usuario: { id: string; papel: Papel };
}

const sha256 = (texto: string) => createHash('sha256').update(texto).digest('hex');

/**
 * Login das extensões sem segredo no navegador (mesmo desenho da POP Suporte):
 * 1. a extensão pede um desafio informando usuário, instalação e o hash de um nonce dela;
 * 2. o serviço manda outro nonce pelo canal da instalação, só para aquele usuário;
 * 3. a extensão devolve os dois nonces e recebe um JWT, que fica só em memória.
 * Só quem está logado na Kentro como aquele usuário, com a extensão aberta, recebe o nonce do passo 2.
 * O papel vem da instalação: a de Gestão só é entregue a administradores.
 */
@Injectable()
export class AcessoService {
  private readonly desafios = new Map<string, Desafio>();
  private readonly pedidosPorUsuario = new Map<string, number[]>();

  constructor(
    @Inject(CONFIG_APP) private readonly config: ConfigApp,
    private readonly canal: CanalClient,
  ) {}

  private limparVencidos(agora: number): void {
    for (const [cid, d] of this.desafios) if (d.expiraEm <= agora) this.desafios.delete(cid);
  }

  private limitar(userId: string, agora: number): void {
    const recentes = (this.pedidosPorUsuario.get(userId) ?? []).filter((t) => t > agora - 60_000);
    if (recentes.length >= DESAFIOS_POR_MINUTO) {
      throw new ErroApi(429, 'LIMITE_DE_REQUISICOES', 'Muitas tentativas de entrada seguidas. Aguarde um minuto.');
    }
    recentes.push(agora);
    this.pedidosPorUsuario.set(userId, recentes);
  }

  async desafiar(pedido: PedidoDesafio, agora = Date.now()): Promise<{ cid: string }> {
    const dominio = pedido.instanceDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (dominio !== this.config.kentro.dominio) {
      throw new ErroApi(403, 'INSTANCIA_DESCONHECIDA', 'Esta extensão não está liberada para esta instância.');
    }
    const instalacao = this.config.kentro.instalacoes.find((i) => i.id === String(pedido.installId).trim());
    if (!instalacao) {
      throw new ErroApi(403, 'INSTALACAO_DESCONHECIDA', 'Esta instalação da extensão ainda não foi liberada no serviço. Avise o suporte da Kentro.');
    }
    if (!instalacao.tokenCanal) {
      throw new ErroApi(503, 'CANAL_NAO_CONFIGURADO', 'O serviço ainda não foi configurado para esta instalação. Avise o suporte da Kentro.');
    }
    this.limparVencidos(agora);
    this.limitar(pedido.userId, agora);

    const desafio: Desafio = {
      cid: randomBytes(16).toString('base64url'),
      nonce: randomBytes(32).toString('base64url'),
      clientNonceHash: pedido.clientNonceHash.toLowerCase(),
      userId: pedido.userId,
      instalacaoId: instalacao.id,
      papel: instalacao.papel,
      expiraEm: agora + VALIDADE_DESAFIO_MS,
    };
    this.desafios.set(desafio.cid, desafio);
    const ok = await this.canal.publicar(instalacao, TOPICO_AUTH, { cid: desafio.cid, nonce: desafio.nonce }, `user:${pedido.userId}`);
    if (!ok) {
      this.desafios.delete(desafio.cid);
      throw new ErroApi(503, 'CANAL_INDISPONIVEL', 'Não foi possível confirmar seu acesso agora. Tente de novo em instantes.');
    }
    return { cid: desafio.cid };
  }

  /** Cada desafio vale uma vez só: confere e apaga, dê certo ou não. */
  verificar(cid: string, nonce: string, clientNonce: string, agora = Date.now()): Sessao {
    const desafio = this.desafios.get(cid);
    this.desafios.delete(cid);
    const invalido = new ErroApi(401, 'DESAFIO_INVALIDO', 'Não foi possível confirmar seu acesso. Feche e abra de novo.');
    if (!desafio || desafio.expiraEm <= agora) throw invalido;
    if (!compararSeguro(nonce, desafio.nonce) || !compararSeguro(sha256(clientNonce), desafio.clientNonceHash)) throw invalido;

    const token = emitirJwt({ sub: desafio.userId, papel: desafio.papel, ins: desafio.instalacaoId }, this.config.jwtSegredo, VALIDADE_SESSAO_S, agora);
    return { token, expiraEm: VALIDADE_SESSAO_S, usuario: { id: desafio.userId, papel: desafio.papel } };
  }
}
