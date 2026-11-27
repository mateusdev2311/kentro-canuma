import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsObject, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { RequisicaoAutenticada, SessaoGuard, SoAdmin } from '../acesso/sessao.guard';
import { ErroApi } from '../comum/erros';
import { OrcamentosService } from './orcamentos.service';
import { htmlVisualizador } from './visualizador';

class CabecalhoDto {
  @IsString() @MaxLength(400) cliente!: string;
  @IsString() @MaxLength(400) documento!: string;
  @IsString() @MaxLength(400) endereco!: string;
  @IsString() @MaxLength(400) contato!: string;
  @IsOptional() @IsString() @MaxLength(400) telefone?: string;
  @IsOptional() @IsString() @MaxLength(400) email?: string;
  @IsOptional() @IsString() @MaxLength(400) acompanhamento?: string;
}

class PrecoDto {
  @IsInt() @Min(0) @Max(1_000_000_000) valorCentavos!: number;
  @IsString() @MaxLength(400) pagamento!: string;
  @IsOptional() @Transform(({ value }) => (value === '' ? null : value)) validadeDias?: number | null;
  @IsOptional() @IsString() @MaxLength(400) horario?: string;
}

class PedidoDto {
  @IsString() @MaxLength(60) modeloId!: string;
  @IsOptional() @IsInt() oportunidadeId?: number | null;
  @IsOptional() @IsInt() chatId?: number | null;
  @IsOptional() @IsString() @MaxLength(40) contatoTelefone?: string | null;
  @ValidateNested() @Type(() => CabecalhoDto) cabecalho!: CabecalhoDto;
  /** Campos próprios do modelo: conferidos contra o modelo em validarDados. */
  @IsObject() campos!: Record<string, string>;
  @ValidateNested() @Type(() => PrecoDto) preco!: PrecoDto;
}

class MarcarCrmDto {
  @IsBoolean() gravado!: boolean;
}

class NumeracaoDto {
  @IsInt() @Min(1) @Max(99_999) proximo!: number;
}

@Controller('orcamentos')
@UseGuards(SessaoGuard)
export class OrcamentosController {
  constructor(private readonly orcamentos: OrcamentosService) {}

  @Post('previa')
  @HttpCode(200)
  previa(@Body() corpo: PedidoDto, @Req() req: RequisicaoAutenticada) {
    return this.orcamentos.previa(corpo, req.usuario);
  }

  @Post()
  gerar(@Body() corpo: PedidoDto, @Req() req: RequisicaoAutenticada) {
    return this.orcamentos.gerar(corpo, req.usuario);
  }

  @Post(':numero/crm')
  @HttpCode(204)
  async marcarCrm(@Param('numero') numero: string, @Body() corpo: MarcarCrmDto) {
    await this.orcamentos.marcarCrm(numero, corpo.gravado);
  }

  @Post(':numero/enviado')
  @HttpCode(204)
  async marcarEnviado(@Param('numero') numero: string) {
    await this.orcamentos.marcarEnviado(numero);
  }

  /** Só a Gestão (administradores) exclui. */
  @Delete(':numero')
  @SoAdmin()
  @HttpCode(204)
  async excluir(@Param('numero') numero: string, @Req() req: RequisicaoAutenticada) {
    await this.orcamentos.excluir(numero, req.usuario.id);
  }

  /** Orçamentos deste atendimento (painel do atendente): ?chat=123&oportunidades=10,11 */
  @Get('do-atendimento')
  doAtendimento(@Query('chat') chat?: string, @Query('oportunidades') oportunidades?: string) {
    const inteiro = (v: string) => (/^\d{1,12}$/.test(v.trim()) ? Number(v.trim()) : null);
    const chatId = chat ? inteiro(chat) : null;
    const ids = (oportunidades ?? '')
      .split(',')
      .map(inteiro)
      .filter((n): n is number => n != null)
      .slice(0, 20);
    return this.orcamentos.doAtendimento(chatId, ids);
  }

  @Get()
  @SoAdmin()
  listar(@Query('busca') busca?: string, @Query('modelo') modeloId?: string, @Query('pagina') pagina?: string) {
    return this.orcamentos.listar({ busca: busca?.slice(0, 80), modeloId: modeloId || undefined, pagina: Number(pagina) || 1 });
  }

  @Get('numeracao')
  @SoAdmin()
  numeracao() {
    return this.orcamentos.numeracao();
  }

  @Put('numeracao')
  @SoAdmin()
  ajustarNumeracao(@Body() corpo: NumeracaoDto) {
    return this.orcamentos.ajustarNumeracao(corpo.proximo);
  }
}

/** Link público do PDF (vai para o cliente no WhatsApp). Sem sessão: o token no caminho é a chave. */
@Controller('pdf')
export class PdfPublicoController {
  constructor(private readonly orcamentos: OrcamentosService) {}

  @Get(':token/:arquivo')
  async baixar(@Param('token') token: string, @Param('arquivo') arquivo: string, @Query('baixar') baixar: string | undefined, @Res() res: Response) {
    const achado = await this.orcamentos.pdfPublico(token, arquivo);
    if (!achado) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Orçamento não encontrado.');
    res.setHeader('Content-Type', 'application/pdf');
    // A página de visualização (/ver) roda isolada dentro da Kentro, com origem opaca: o PDF.js busca o arquivo daqui.
    res.setHeader('Access-Control-Allow-Origin', '*');
    // ?baixar=1 salva o arquivo (botão Baixar do painel); sem ele, o PDF abre no navegador (link do cliente).
    res.setHeader('Content-Disposition', `${baixar ? 'attachment' : 'inline'}; filename="${achado.arquivo}"`);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.send(achado.pdf);
  }
}

/** Visualizador do PDF (PDF.js) para abrir de dentro da Kentro. Sem sessão: o token no caminho é a chave. */
@Controller('ver')
export class VisualizadorController {
  constructor(private readonly orcamentos: OrcamentosService) {}

  @Get(':token/:arquivo')
  async ver(@Param('token') token: string, @Param('arquivo') arquivo: string, @Res() res: Response) {
    const dados = await this.orcamentos.visualizacao(token, arquivo);
    if (!dados) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Orçamento não encontrado.');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.send(htmlVisualizador(dados));
  }
}
