export type TipoCampo = 'texto' | 'textoLongo' | 'numero' | 'moeda' | 'linhas';

export interface CampoModelo {
  chave: string;
  rotulo: string;
  tipo: TipoCampo;
  obrigatorio?: boolean;
  padrao?: string;
  ajuda?: string;
}

export interface Modelo {
  id: string;
  sigla: string;
  nome: string;
  versao: number;
  conteudo: {
    titulo: string;
    rotulos?: { documento?: string; endereco?: string };
    escopo: string[];
    campos: CampoModelo[];
    caixa: { rotuloValor: string; pagamento: string; validadeDias: number | null; horario: string };
  };
}

export interface Cabecalho {
  cliente: string;
  documento: string;
  endereco: string;
  contato: string;
  telefone: string;
  email: string;
  acompanhamento: string;
}

export interface Preco {
  /** Como o atendente digitou ("1.300,00"); vira centavos no envio. */
  valor: string;
  pagamento: string;
  validadeDias: string;
  horario: string;
}

/** O que fica no rascunho (omni.storage) e vai para o serviço. */
export interface Formulario {
  modeloId: string;
  cabecalho: Cabecalho;
  campos: Record<string, string>;
  preco: Preco;
}

export interface Bloco {
  tipo: 'item' | 'subitem' | 'subtitulo' | 'paragrafo';
  texto: string;
}

export interface Documento {
  numero: string;
  local: string;
  cabecalho: { rotulo: string; valor: string }[];
  institucional: { titulo: string; paragrafos: string[]; chamada: string } | null;
  titulo: string;
  escopo: Bloco[];
  caixa: string[];
  observacoes: Bloco[];
  tituloTermos: string;
  termos: string[];
  encerramento: string;
  assinatura: { nome: string; linhas: string[] };
}

export interface Gerado {
  numero: string;
  cliente: string;
  valorCentavos: number;
  pdfUrl: string;
  nomeArquivo: string;
  mensagem: string;
  oportunidadeId: number | null;
}

export interface OportunidadeResumo {
  id: number;
  titulo: string;
}

/** O atendimento aberto: chat, oportunidades dele e o que já dá para preencher. */
export interface Contexto {
  chatId: number | null;
  telefone: string;
  oportunidades: OportunidadeResumo[];
  oportunidadeId: number | null;
  preenchido: Partial<Cabecalho>;
}
