import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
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

class CriarModeloDto {
  @IsString()
  @MaxLength(60)
  baseId!: string;

  @IsString()
  @MaxLength(80)
  nome!: string;

  @IsString()
  @MaxLength(12)
  sigla!: string;
}

@Controller('modelos')
@UseGuards(SessaoGuard)
export class ModelosController {
  constructor(private readonly modelos: ModelosService) {}

  /** Modelo novo a partir de outro (é assim que a Canumã muda um texto: os originais não se editam). */
  @Post()
  @SoAdmin()
  criar(@Body() corpo: CriarModeloDto, @Req() req: RequisicaoAutenticada) {
    return this.modelos.criar(corpo, req.usuario.id);
  }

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

  /** Exclui o modelo (some da Gestão e dos atendentes; os orçamentos já gerados não mudam). */
  @Delete(':id')
  @SoAdmin()
  @HttpCode(204)
  async excluir(@Param('id') id: string, @Req() req: RequisicaoAutenticada): Promise<void> {
    await this.modelos.excluir(id, req.usuario.id);
  }
}
