import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Matches } from 'class-validator';
import { RequisicaoAutenticada, SessaoGuard, SoAdmin } from '../acesso/sessao.guard';
import { GestaoService } from './gestao.service';

class LinhaBaseDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/) inicio!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) fim!: string;
}

/** Painel da diretoria: só leitura do CRM. Nenhuma rota daqui escreve na Kentro. */
@Controller('gestao')
@UseGuards(SessaoGuard)
@SoAdmin()
export class GestaoController {
  constructor(private readonly gestao: GestaoService) {}

  @Get('metricas')
  metricas(@Query('inicio') inicio = '', @Query('fim') fim = '', @Query('funil') funil = 'todos', @Query('atualizar') atualizar?: string) {
    return this.gestao.metricas(inicio, fim, funil, atualizar === '1');
  }

  @Get('paradas')
  paradas(@Query('funil') funil = 'todos', @Query('dias') dias?: string) {
    return this.gestao.paradas(funil, Math.min(Math.max(Number(dias) || 3, 1), 90));
  }

  @Get('linha-base')
  async linhaBase() {
    return { linhaBase: await this.gestao.linhaBase() };
  }

  @Post('linha-base')
  async gravarLinhaBase(@Body() corpo: LinhaBaseDto, @Req() req: RequisicaoAutenticada) {
    return { linhaBase: await this.gestao.gravarLinhaBase(corpo.inicio, corpo.fim, req.usuario.id) };
  }
}
