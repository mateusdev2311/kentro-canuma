import { CanActivate, ExecutionContext, Inject, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ConfigApp, CONFIG_APP, Papel } from '../comum/config';
import { ErroApi } from '../comum/erros';
import { verificarJwt } from './jwt';

const CHAVE_PAPEL = 'papelExigido';

/** Rotas da extensão de Gestão. Sem o decorator, qualquer sessão válida passa. */
export const SoAdmin = () => SetMetadata(CHAVE_PAPEL, 'admin');

export interface Usuario {
  /** Confirmado pelo desafio do canal. */
  id: string;
  papel: Papel;
  /** Nome como a Kentro informou à extensão (só para exibir: não é prova de nada). */
  nome: string | null;
}

export interface RequisicaoAutenticada extends Request {
  usuario: Usuario;
}

function nomeDe(req: Request): string | null {
  try {
    return decodeURIComponent(req.header('X-Kentro-Usuario-Nome') ?? '').trim().slice(0, 120) || null;
  } catch {
    return null;
  }
}

@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(
    @Inject(CONFIG_APP) private readonly config: ConfigApp,
    private readonly reflector: Reflector,
  ) {}

  canActivate(contexto: ExecutionContext): boolean {
    const req = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    const token = (req.header('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
    const claims = token ? verificarJwt(token, this.config.jwtSegredo) : null;
    if (!claims) throw new ErroApi(401, 'SESSAO_INVALIDA', 'Sua sessão expirou. Feche e abra de novo.');

    const exigido = this.reflector.getAllAndOverride<Papel | undefined>(CHAVE_PAPEL, [contexto.getHandler(), contexto.getClass()]);
    if (exigido === 'admin' && claims.papel !== 'admin') {
      throw new ErroApi(403, 'SO_ADMIN', 'Esta área é só para administradores.');
    }
    req.usuario = { id: claims.sub, papel: claims.papel, nome: nomeDe(req) };
    return true;
  }
}
