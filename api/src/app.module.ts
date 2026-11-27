import { DynamicModule, Module } from '@nestjs/common';
import { AcessoController } from './acesso/acesso.controller';
import { AcessoService } from './acesso/acesso.service';
import { CanalClient } from './acesso/canal.client';
import { SessaoGuard } from './acesso/sessao.guard';
import { ExtensaoController } from './arquivos-extensao/extensao.controller';
import { ConfigApp, CONFIG_APP } from './comum/config';
import { Fetch, FETCH } from './comum/fetch';
import { PrismaService } from './comum/prisma.service';
import { GestaoController } from './crm/gestao.controller';
import { GestaoService } from './crm/gestao.service';
import { McpClient } from './crm/mcp.client';
import { ModelosController } from './modelos/modelos.controller';
import { ModelosService } from './modelos/modelos.service';
import { OrcamentosController, PdfPublicoController, VisualizadorController } from './orcamentos/orcamentos.controller';
import { OrcamentosService } from './orcamentos/orcamentos.service';
import { SaudeController } from './saude/saude.controller';

export interface OpcoesApp {
  /** Substitui o fetch de produção (os testes usam uma Kentro falsa: canal e MCP). */
  fetch?: Fetch;
}

@Module({})
export class AppModule {
  static com(config: ConfigApp, opcoes: OpcoesApp = {}): DynamicModule {
    return {
      module: AppModule,
      providers: [
        { provide: CONFIG_APP, useValue: config },
        { provide: FETCH, useValue: opcoes.fetch ?? fetch },
        PrismaService,
        CanalClient,
        AcessoService,
        SessaoGuard,
        ModelosService,
        OrcamentosService,
        McpClient,
        GestaoService,
      ],
      controllers: [SaudeController, ExtensaoController, AcessoController, ModelosController, OrcamentosController, PdfPublicoController, VisualizadorController, GestaoController],
    };
  }
}
