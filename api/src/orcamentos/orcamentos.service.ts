import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Usuario } from '../acesso/sessao.guard';
import { ConfigApp, CONFIG_APP } from '../comum/config';
import { ErroApi } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { ModelosService } from '../modelos/modelos.service';
import { MENSAGEM_PADRAO } from '../modelos/textos';
import { DadosOrcamento, validarDados } from './dados';
import { Documento, montarDocumento } from './documento';
import { anoMesDe, formatarNumero, reservarNumero } from './numeracao';
import { renderizarPdf } from './pdf';

export interface PedidoOrcamento extends DadosOrcamento {
  modeloId: string;
  oportunidadeId?: number | null;
  chatId?: number | null;
  contatoTelefone?: string | null;
}

export interface OrcamentoGerado {
  numero: string;
  cliente: string;
  valorCentavos: number;
  pdfUrl: string;
  nomeArquivo: string;
  mensagem: string;
  oportunidadeId: number | null;
}

const nomeArquivo = (numero: string) => `Orcamento-Canuma-${numero}.pdf`;

@Injectable()
export class OrcamentosService {
  private readonly logger = new Logger('Orçamentos');
  private readonly papel: Buffer | null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly modelos: ModelosService,
    @Inject(CONFIG_APP) private readonly config: ConfigApp,
  ) {
    try {
      this.papel = readFileSync(path.join(config.dirAssets, 'papel-timbrado.png'));
    } catch {
      this.papel = null;
      this.logger.warn('Papel timbrado não encontrado: os PDFs saem sem o fundo da Canumã.');
    }
  }

  private emailDe(usuario: Usuario): string {
    return this.config.assinatura.emails[usuario.id] ?? this.config.assinatura.emailPadrao;
  }

  private contexto(usuario: Usuario, numero: string, data: Date) {
    return {
      numero,
      data,
      atendenteNome: usuario.nome || 'Equipe Canumã',
      emailAtendente: this.emailDe(usuario),
      telefones: this.config.assinatura.telefones,
    };
  }

  pdfUrl(numero: string, token: string): string {
    return `${this.config.urlPublica}/pdf/${token}/${nomeArquivo(numero)}`;
  }

  /** Página que mostra o PDF dentro da Kentro (o visualizador do Chrome é bloqueado lá: ver visualizador.ts). */
  verUrl(numero: string, token: string): string {
    return `${this.config.urlPublica}/ver/${token}/${nomeArquivo(numero)}`;
  }

  /** Dados da página de visualização, sem carregar o PDF. */
  async visualizacao(token: string, arquivo: string): Promise<{ numero: string; pdfUrl: string; nomeArquivo: string } | null> {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
    const o = await this.prisma.orcamento.findUnique({ where: { tokenPdf: token }, select: { numero: true } });
    if (!o || arquivo !== nomeArquivo(o.numero)) return null;
    return { numero: o.numero, pdfUrl: this.pdfUrl(o.numero, token), nomeArquivo: nomeArquivo(o.numero) };
  }

  /** Prévia: o documento montado, com o número que ainda vai ser reservado. Não grava nada. */
  async previa(pedido: PedidoOrcamento, usuario: Usuario): Promise<{ documento: Documento; erros: string[] }> {
    const modelo = await this.modelos.atual(pedido.modeloId);
    const { dados, erros } = validarDados(modelo.conteudo, pedido);
    const agora = new Date();
    const documento = montarDocumento(modelo.conteudo, dados, this.contexto(usuario, `${anoMesDe(agora)}-___`, agora));
    return { documento, erros };
  }

  async gerar(pedido: PedidoOrcamento, usuario: Usuario): Promise<OrcamentoGerado> {
    const modelo = await this.modelos.atual(pedido.modeloId);
    const { dados, erros } = validarDados(modelo.conteudo, pedido);
    if (erros.length) throw new ErroApi(400, 'ORCAMENTO_INCOMPLETO', 'Há campos para corrigir antes de gerar.', { erros });

    const agora = new Date();
    const token = randomBytes(24).toString('base64url');
    // O número sai de um comando atômico curto; o PDF é desenhado fora de qualquer trava.
    // (Uma transação segurando a linha do mês durante o PDF travava dois atendentes gerando juntos.)
    const numero = await reservarNumero(this.prisma, anoMesDe(agora));
    const documento = montarDocumento(modelo.conteudo, dados, this.contexto(usuario, numero, agora));
    const pdf = await renderizarPdf(documento, this.papel);
    try {
      await this.prisma.orcamento.create({
        data: {
          numero,
          modeloId: modelo.id,
          modeloVersao: modelo.versao,
          oportunidadeId: pedido.oportunidadeId ?? null,
          chatId: pedido.chatId ?? null,
          contatoTelefone: pedido.contatoTelefone?.slice(0, 40) ?? null,
          cliente: dados.cabecalho.cliente,
          campos: { cabecalho: dados.cabecalho, campos: dados.campos, preco: dados.preco } as unknown as Prisma.InputJsonValue,
          valorCentavos: dados.preco.valorCentavos,
          atendenteId: usuario.id,
          atendenteNome: usuario.nome,
          pdf: new Uint8Array(pdf),
          tokenPdf: token,
        },
      });
    } catch (erro) {
      this.logger.error(`O número ${numero} foi reservado mas o orçamento não foi gravado: fica um buraco na sequência.`);
      throw erro;
    }
    this.logger.log(`Orçamento ${numero} gerado (modelo ${modelo.id} v${modelo.versao}, usuário ${usuario.id}).`);
    return {
      numero,
      cliente: dados.cabecalho.cliente,
      valorCentavos: dados.preco.valorCentavos,
      pdfUrl: this.pdfUrl(numero, token),
      nomeArquivo: nomeArquivo(numero),
      mensagem: MENSAGEM_PADRAO,
      oportunidadeId: pedido.oportunidadeId ?? null,
    };
  }

  private async existente(numero: string) {
    const o = await this.prisma.orcamento.findUnique({ where: { numero }, select: { numero: true } });
    if (!o) throw new ErroApi(404, 'ORCAMENTO_NAO_ENCONTRADO', 'Orçamento não encontrado.');
  }

  /** A extensão grava valor e formulário na oportunidade (pela sessão do atendente) e avisa aqui. */
  async marcarCrm(numero: string, gravado: boolean): Promise<void> {
    await this.existente(numero);
    await this.prisma.orcamento.update({ where: { numero }, data: { gravadoNoCrm: gravado, gravadoNoCrmEm: gravado ? new Date() : null } });
  }

  /**
   * Exclui o orçamento e o PDF (o link enviado ao cliente para de abrir). O número NÃO volta para a sequência:
   * um número nunca se repete. O valor já gravado na oportunidade do CRM não é mexido.
   */
  async excluir(numero: string, usuarioId: string): Promise<void> {
    const o = await this.prisma.orcamento.findUnique({ where: { numero }, select: { numero: true, cliente: true, oportunidadeId: true } });
    if (!o) throw new ErroApi(404, 'ORCAMENTO_NAO_ENCONTRADO', 'Orçamento não encontrado.');
    await this.prisma.orcamento.delete({ where: { numero } });
    this.logger.warn(`Orçamento ${numero} excluído pelo usuário ${usuarioId}${o.oportunidadeId ? ` (oportunidade ${o.oportunidadeId})` : ''}.`);
  }

  async marcarEnviado(numero: string): Promise<void> {
    await this.existente(numero);
    await this.prisma.orcamento.update({ where: { numero }, data: { enviadoEm: new Date() } });
  }

  /** PDF pelo link público. O token tem 192 bits: sem ele não se chega a nenhum orçamento. */
  async pdfPublico(token: string, arquivo: string): Promise<{ pdf: Buffer; arquivo: string } | null> {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
    const o = await this.prisma.orcamento.findUnique({ where: { tokenPdf: token }, select: { numero: true, pdf: true } });
    if (!o || arquivo !== nomeArquivo(o.numero)) return null;
    return { pdf: Buffer.from(o.pdf), arquivo };
  }

  /**
   * Orçamentos já gerados neste atendimento (pela conversa ou pelas oportunidades dela), para o painel do
   * atendente: ficam salvos e dá para baixar e reenviar a qualquer momento.
   */
  async doAtendimento(chatId: number | null, oportunidadeIds: number[]) {
    if (chatId == null && !oportunidadeIds.length) return { itens: [] };
    const [itens, modelos] = await Promise.all([
      this.prisma.orcamento.findMany({
        where: { OR: [...(chatId != null ? [{ chatId }] : []), ...(oportunidadeIds.length ? [{ oportunidadeId: { in: oportunidadeIds } }] : [])] },
        orderBy: { criadoEm: 'desc' },
        take: 30,
        select: {
          numero: true,
          cliente: true,
          modeloId: true,
          valorCentavos: true,
          atendenteId: true,
          atendenteNome: true,
          criadoEm: true,
          tokenPdf: true,
          gravadoNoCrm: true,
          enviadoEm: true,
          oportunidadeId: true,
        },
      }),
      this.prisma.modelo.findMany({ select: { id: true, nome: true, sigla: true } }),
    ]);
    const nomes = new Map(modelos.map((m) => [m.id, m]));
    return {
      itens: itens.map((o) => ({
        numero: o.numero,
        cliente: o.cliente,
        modelo: nomes.get(o.modeloId)?.nome ?? o.modeloId,
        sigla: nomes.get(o.modeloId)?.sigla ?? '',
        valorCentavos: o.valorCentavos,
        atendente: o.atendenteNome ?? `Usuário ${o.atendenteId}`,
        criadoEm: o.criadoEm.toISOString(),
        pdfUrl: this.pdfUrl(o.numero, o.tokenPdf),
        verUrl: this.verUrl(o.numero, o.tokenPdf),
        nomeArquivo: nomeArquivo(o.numero),
        mensagem: MENSAGEM_PADRAO,
        gravadoNoCrm: o.gravadoNoCrm,
        enviadoEm: o.enviadoEm?.toISOString() ?? null,
        oportunidadeId: o.oportunidadeId,
      })),
    };
  }

  async listar(filtro: { busca?: string; modeloId?: string; pagina?: number; porPagina?: number }) {
    const porPagina = Math.min(Math.max(filtro.porPagina ?? 25, 1), 100);
    const pagina = Math.max(filtro.pagina ?? 1, 1);
    const busca = filtro.busca?.trim();
    const where: Prisma.OrcamentoWhereInput = {
      ...(filtro.modeloId && { modeloId: filtro.modeloId }),
      ...(busca && { OR: [{ numero: { startsWith: busca } }, { cliente: { contains: busca, mode: 'insensitive' } }] }),
    };
    const [total, itens, modelos] = await Promise.all([
      this.prisma.orcamento.count({ where }),
      this.prisma.orcamento.findMany({
        where,
        orderBy: { criadoEm: 'desc' },
        skip: (pagina - 1) * porPagina,
        take: porPagina,
        select: {
          numero: true,
          cliente: true,
          modeloId: true,
          modeloVersao: true,
          valorCentavos: true,
          atendenteId: true,
          atendenteNome: true,
          criadoEm: true,
          tokenPdf: true,
          gravadoNoCrm: true,
          enviadoEm: true,
          oportunidadeId: true,
        },
      }),
      this.prisma.modelo.findMany({ select: { id: true, nome: true, sigla: true } }),
    ]);
    const nomes = new Map(modelos.map((m) => [m.id, m]));
    return {
      total,
      pagina,
      porPagina,
      itens: itens.map((o) => ({
        numero: o.numero,
        cliente: o.cliente,
        modelo: nomes.get(o.modeloId)?.nome ?? o.modeloId,
        sigla: nomes.get(o.modeloId)?.sigla ?? '',
        modeloVersao: o.modeloVersao,
        valorCentavos: o.valorCentavos,
        atendente: o.atendenteNome ?? `Usuário ${o.atendenteId}`,
        criadoEm: o.criadoEm.toISOString(),
        pdfUrl: this.pdfUrl(o.numero, o.tokenPdf),
        verUrl: this.verUrl(o.numero, o.tokenPdf),
        gravadoNoCrm: o.gravadoNoCrm,
        enviadoEm: o.enviadoEm?.toISOString() ?? null,
        oportunidadeId: o.oportunidadeId,
      })),
    };
  }

  /** Próximo número do mês atual (para alinhar com a numeração manual que a Canumã já usa). */
  async numeracao() {
    const anoMes = anoMesDe(new Date());
    const linha = await this.prisma.sequencia.findUnique({ where: { anoMes } });
    return { anoMes, proximo: formatarNumero(anoMes, (linha?.ultimoNumero ?? 0) + 1), ultimo: linha?.ultimoNumero ?? 0 };
  }

  /** Só avança: nunca volta para um número que pode já ter sido usado. */
  async ajustarNumeracao(proximo: number) {
    if (!Number.isInteger(proximo) || proximo < 1 || proximo > 99_999) throw new ErroApi(400, 'NUMERO_INVALIDO', 'Número inválido.');
    const anoMes = anoMesDe(new Date());
    await this.prisma.$executeRaw`
      INSERT INTO sequencias (ano_mes, ultimo_numero) VALUES (${anoMes}, ${proximo - 1})
      ON CONFLICT (ano_mes) DO UPDATE SET ultimo_numero = GREATEST(sequencias.ultimo_numero, ${proximo - 1})`;
    return this.numeracao();
  }
}
