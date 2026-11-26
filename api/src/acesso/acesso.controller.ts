import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches, MaxLength } from 'class-validator';
import { AcessoService } from './acesso.service';

// A extensão manda ids como número ou texto: tudo vira texto.
const comoTexto = () => Transform(({ value }) => (value == null ? value : String(value)));

class PedidoDesafioDto {
  @comoTexto()
  @IsString()
  @Matches(/^\d{1,12}$/)
  userId!: string;

  @comoTexto()
  @IsString()
  @Matches(/^\d{1,12}$/)
  installId!: string;

  @IsString()
  @MaxLength(120)
  instanceDomain!: string;

  @IsString()
  @Matches(/^[0-9a-fA-F]{64}$/)
  clientNonceHash!: string;
}

class VerificacaoDto {
  @IsString()
  @Length(8, 64)
  cid!: string;

  @IsString()
  @Length(16, 128)
  nonce!: string;

  @IsString()
  @Length(16, 128)
  clientNonce!: string;
}

@Controller('auth')
export class AcessoController {
  constructor(private readonly acesso: AcessoService) {}

  @Post('desafio')
  @HttpCode(200)
  desafio(@Body() corpo: PedidoDesafioDto) {
    return this.acesso.desafiar(corpo);
  }

  @Post('verificar')
  @HttpCode(200)
  verificar(@Body() corpo: VerificacaoDto) {
    return this.acesso.verificar(corpo.cid, corpo.nonce, corpo.clientNonce);
  }
}
