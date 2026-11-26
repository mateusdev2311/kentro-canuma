import { createHmac, timingSafeEqual } from 'node:crypto';

/** JWT HS256 mínimo (sem dependência): só o que o serviço emite e confere. */

export interface Claims {
  /** Id do usuário da Kentro, confirmado pelo desafio do canal. */
  sub: string;
  papel: 'atendente' | 'admin';
  /** Instalação por onde o login aconteceu. */
  ins: string;
  iat: number;
  exp: number;
}

const b64 = (dados: Buffer | string) => Buffer.from(dados).toString('base64url');

function assinar(conteudo: string, segredo: string): string {
  return createHmac('sha256', segredo).update(conteudo).digest('base64url');
}

export function emitirJwt(claims: Omit<Claims, 'iat' | 'exp'>, segredo: string, validadeSegundos: number, agora = Date.now()): string {
  const iat = Math.floor(agora / 1000);
  const cabecalho = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const corpo = b64(JSON.stringify({ ...claims, iat, exp: iat + validadeSegundos }));
  return `${cabecalho}.${corpo}.${assinar(`${cabecalho}.${corpo}`, segredo)}`;
}

/** Devolve as claims ou null (assinatura errada, formato inválido ou vencido). */
export function verificarJwt(token: string, segredo: string, agora = Date.now()): Claims | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [cabecalho, corpo, assinatura] = partes;
  const esperada = Buffer.from(assinar(`${cabecalho}.${corpo}`, segredo));
  const recebida = Buffer.from(assinatura);
  if (esperada.length !== recebida.length || !timingSafeEqual(esperada, recebida)) return null;
  try {
    const cab = JSON.parse(Buffer.from(cabecalho, 'base64url').toString('utf8'));
    if (cab?.alg !== 'HS256') return null;
    const claims = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8')) as Claims;
    if (typeof claims.exp !== 'number' || claims.exp * 1000 <= agora) return null;
    if (typeof claims.sub !== 'string' || (claims.papel !== 'atendente' && claims.papel !== 'admin')) return null;
    return claims;
  } catch {
    return null;
  }
}
