import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ErroApi } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { MODELOS_INICIAIS } from './modelos-iniciais';
import { ConteudoModelo } from './tipos';
import { validarConteudo } from './validar';

export interface ModeloAtual {
  id: string;
  sigla: string;
  nome: string;
  tipo: string;
  ordem: number;
  ativo: boolean;
  versao: number;
  conteudo: ConteudoModelo;
  atualizadoEm: string;
}

@Injectable()
export class ModelosService implements OnModuleInit {
  private readonly logger = new Logger('Modelos');

  constructor(private readonly prisma: PrismaService) {}

  /** Carga inicial: cada modelo que ainda não existe entra com a versão 1. Modelo já gravado não é tocado. */
  async onModuleInit(): Promise<void> {
    await this.carregarIniciais();
  }

  async carregarIniciais(): Promise<number> {
    let novos = 0;
    for (const [ordem, m] of MODELOS_INICIAIS.entries()) {
      const existe = await this.prisma.modelo.findUnique({ where: { id: m.id }, select: { id: true } });
      if (existe) continue;
      await this.prisma.$transaction([
        this.prisma.modelo.create({ data: { id: m.id, sigla: m.sigla, nome: m.nome, tipo: m.tipo, ordem, versaoAtual: 1 } }),
        this.prisma.modeloVersao.create({ data: { modeloId: m.id, versao: 1, conteudo: m.conteudo as unknown as Prisma.InputJsonValue } }),
      ]);
      novos++;
    }
    if (novos) this.logger.log(`${novos} modelo(s) carregado(s) na primeira subida.`);
    return novos;
  }

  async listar(incluirInativos = false): Promise<ModeloAtual[]> {
    const modelos = await this.prisma.modelo.findMany({
      where: incluirInativos ? {} : { ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    });
    const versoes = await this.prisma.modeloVersao.findMany({
      where: { OR: modelos.map((m) => ({ modeloId: m.id, versao: m.versaoAtual })) },
    });
    const porId = new Map(versoes.map((v) => [v.modeloId, v]));
    return modelos.map((m) => ({
      id: m.id,
      sigla: m.sigla,
      nome: m.nome,
      tipo: m.tipo,
      ordem: m.ordem,
      ativo: m.ativo,
      versao: m.versaoAtual,
      conteudo: porId.get(m.id)!.conteudo as unknown as ConteudoModelo,
      atualizadoEm: m.atualizadoEm.toISOString(),
    }));
  }

  /** Modelo na versão em uso (o orçamento sempre sai da versão atual). */
  async atual(id: string): Promise<ModeloAtual> {
    const m = await this.prisma.modelo.findUnique({ where: { id } });
    if (!m || !m.ativo) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo de orçamento não encontrado. Atualize a tela.');
    const v = await this.prisma.modeloVersao.findUniqueOrThrow({ where: { modeloId_versao: { modeloId: id, versao: m.versaoAtual } } });
    return {
      id: m.id,
      sigla: m.sigla,
      nome: m.nome,
      tipo: m.tipo,
      ordem: m.ordem,
      ativo: m.ativo,
      versao: m.versaoAtual,
      conteudo: v.conteudo as unknown as ConteudoModelo,
      atualizadoEm: m.atualizadoEm.toISOString(),
    };
  }

  /** Grava uma versão nova (a anterior continua guardada, e os orçamentos antigos apontam para ela). */
  async salvar(id: string, dados: { nome?: string; sigla?: string; ativo?: boolean; conteudo?: unknown }, usuarioId: string) {
    const m = await this.prisma.modelo.findUnique({ where: { id } });
    if (!m) throw new ErroApi(404, 'MODELO_NAO_ENCONTRADO', 'Modelo não encontrado.');
    if (dados.conteudo !== undefined) {
      const erros = validarConteudo(dados.conteudo);
      if (erros.length) throw new ErroApi(400, 'MODELO_INVALIDO', 'O modelo tem campos para corrigir.', { erros });
    }
    const nome = dados.nome?.trim();
    const sigla = dados.sigla?.trim();
    if (nome !== undefined && (!nome || nome.length > 80)) throw new ErroApi(400, 'MODELO_INVALIDO', 'Nome do modelo: 1 a 80 caracteres.');
    if (sigla !== undefined && (!sigla || sigla.length > 12)) throw new ErroApi(400, 'MODELO_INVALIDO', 'Sigla: 1 a 12 caracteres.');

    await this.prisma.$transaction(async (tx) => {
      let versaoAtual = m.versaoAtual;
      if (dados.conteudo !== undefined) {
        const ultima = await tx.modeloVersao.aggregate({ where: { modeloId: id }, _max: { versao: true } });
        versaoAtual = (ultima._max.versao ?? 0) + 1;
        await tx.modeloVersao.create({
          data: { modeloId: id, versao: versaoAtual, conteudo: dados.conteudo as Prisma.InputJsonValue, criadoPor: usuarioId },
        });
      }
      await tx.modelo.update({
        where: { id },
        data: { versaoAtual, ...(nome !== undefined && { nome }), ...(sigla !== undefined && { sigla }), ...(dados.ativo !== undefined && { ativo: dados.ativo }) },
      });
    });
    const [salvo] = (await this.listar(true)).filter((x) => x.id === id);
    return salvo;
  }

  async versoes(id: string) {
    const lista = await this.prisma.modeloVersao.findMany({
      where: { modeloId: id },
      orderBy: { versao: 'desc' },
      select: { versao: true, criadoEm: true, criadoPor: true },
    });
    return lista.map((v) => ({ versao: v.versao, criadoEm: v.criadoEm.toISOString(), criadoPor: v.criadoPor }));
  }
}
