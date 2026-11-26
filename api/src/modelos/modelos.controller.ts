import { Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import { IsBoolean, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { RequisicaoAutenticada, SessaoGuard, SoAdmin } from '../acesso/sessao.guard';
import { ModelosService } from './modelos.service';

class SalvarModeloDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12)
  sigla?: string;

  @IsOptional()
  @IsBoolean()
  ativo?: boolean;

  /** ConteudoModelo inteiro. A forma é conferida em validarConteudo. */
  @IsOptional()
  @IsObject()
  conteudo?: Record<string, unknown>;
}

@Controller('modelos')
@UseGuards(SessaoGuard)
export class ModelosController {
  constructor(private readonly modelos: ModelosService) {}

  /** Modelos ativos, para a tela do atendente. */
  @Get()
  async listar() {
    return { modelos: await this.modelos.listar() };
  }

  /** Todos, inclusive os desativados (Gestão). */
  @Get('todos')
  @SoAdmin()
  async todos() {
    return { modelos: await this.modelos.listar(true) };
  }

  @Get(':id/versoes')
  @SoAdmin()
  async versoes(@Param('id') id: string) {
    return { versoes: await this.modelos.versoes(id) };
  }

  @Put(':id')
  @SoAdmin()
  salvar(@Param('id') id: string, @Body() corpo: SalvarModeloDto, @Req() req: RequisicaoAutenticada) {
    return this.modelos.salvar(id, corpo, req.usuario.id);
  }
}
