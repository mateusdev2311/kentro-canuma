import { createHash, randomBytes } from 'node:crypto';
import * as path from 'node:path';
import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule, OpcoesApp } from '../src/app.module';
import { ConfigApp } from '../src/comum/config';
import { configurarApp } from '../src/comum/configurar-app';

export const DOMINIO = 'canuma.atenderbem.teste';
export const INSTALACAO_ORC = '31';
export const INSTALACAO_GES = '32';

export function configDeTeste(sobrescrever: Partial<ConfigApp> = {}): ConfigApp {
  return {
    porta: 0,
    databaseUrl: process.env.DATABASE_URL ?? '',
    urlPublica: 'https://canuma-servico.kentro.teste',
    dirExtensao: path.join(__dirname, '..', '..', 'extension'),
    dirAssets: path.join(__dirname, '..', 'assets'),
    jwtSegredo: 'segredo-de-teste-com-mais-de-32-caracteres!!',
    kentro: {
      dominio: DOMINIO,
      instalacoes: [
        { id: INSTALACAO_ORC, tokenCanal: 'token-canal-orc', papel: 'atendente' },
        { id: INSTALACAO_GES, tokenCanal: 'token-canal-ges', papel: 'admin' },
      ],
      mcpUrl: `https://${DOMINIO}/mcp`,
      mcpChave: 'chave-mcp-teste',
    },
    assinatura: { telefones: '(11) 94373-7770 · (19) 99830-1179', emailPadrao: 'comercial1@canuma.com.br', emails: { '512': 'comercial3@canuma.com.br' } },
    ...sobrescrever,
  };
}

export interface Publicacao {
  url: string;
  token: string;
  corpo: { topic: string; payload: { cid: string; nonce: string }; to: string };
}

/**
 * Kentro falsa: guarda o que foi publicado no canal e responde o MCP com `ferramentas[nome](args)`.
 * `canalFora` simula a Kentro recusando a publicação.
 */
export function kentroFalsa(opcoes: { ferramentas?: Record<string, (args: Record<string, unknown>) => unknown>; canalFora?: boolean } = {}) {
  const publicacoes: Publicacao[] = [];
  const chamadasMcp: { nome: string; args: Record<string, unknown> }[] = [];
  const fn = (async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = String(entrada);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const corpo = init?.body ? JSON.parse(String(init.body)) : {};
    if (url.startsWith(`https://${DOMINIO}/api/extensions/`)) {
      if (opcoes.canalFora) return new Response('{"error":"breaker"}', { status: 429 });
      publicacoes.push({ url, token: headers.Authorization?.replace('Bearer ', '') ?? '', corpo });
      return new Response('{"delivered":1}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (url === `https://${DOMINIO}/mcp`) {
      if (headers.Authorization !== 'Bearer chave-mcp-teste') return new Response('{"error":"unauthorized"}', { status: 401 });
      if (corpo.method === 'initialize') {
        return new Response(JSON.stringify({ jsonrpc: '2.0', id: corpo.id, result: { protocolVersion: '2025-06-18', capabilities: {} } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json', 'mcp-session-id': 'sessao-1' },
        });
      }
      if (corpo.method === 'notifications/initialized') return new Response('', { status: 202 });
      if (corpo.method === 'tools/call') {
        const { name, arguments: args } = corpo.params;
        chamadasMcp.push({ nome: name, args });
        const resultado = opcoes.ferramentas?.[name]?.(args) ?? { count: 0, opportunities: [] };
        // Responde em SSE, como o streamable HTTP pode fazer.
        const evento = JSON.stringify({ jsonrpc: '2.0', id: corpo.id, result: { content: [{ type: 'text', text: JSON.stringify(resultado) }] } });
        return new Response(`event: message\ndata: ${evento}\n\n`, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
      }
    }
    return new Response('', { status: 404 });
  }) as typeof fetch;
  return { fetch: fn, publicacoes, chamadasMcp };
}

export async function criarAppDeTeste(sobrescrever: Partial<ConfigApp> = {}, opcoes: OpcoesApp = {}): Promise<INestApplication> {
  const config = configDeTeste(sobrescrever);
  const modulo = await Test.createTestingModule({ imports: [AppModule.com(config, opcoes)] }).compile();
  const app = modulo.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configurarApp(app);
  await app.init();
  return app;
}

export async function limparBanco(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE orcamentos, sequencias, metricas_cache, linha_base, modelo_versoes, modelos');
}

/** Faz o login completo como a extensão faria: desafio → nonce pelo canal → verificação. */
export async function entrar(
  app: INestApplication,
  kentro: ReturnType<typeof kentroFalsa>,
  userId = '514',
  installId = INSTALACAO_ORC,
): Promise<string> {
  const clientNonce = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(clientNonce).digest('hex');
  const d = await request(app.getHttpServer())
    .post('/auth/desafio')
    .send({ userId: Number(userId), installId: Number(installId), instanceDomain: DOMINIO, clientNonceHash: hash })
    .expect(200);
  const pub = kentro.publicacoes.at(-1)!;
  const v = await request(app.getHttpServer())
    .post('/auth/verificar')
    .send({ cid: d.body.cid, nonce: pub.corpo.payload.nonce, clientNonce })
    .expect(200);
  return v.body.token as string;
}
