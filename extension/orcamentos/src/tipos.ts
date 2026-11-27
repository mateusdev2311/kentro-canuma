export type TipoCampo = 'texto' | 'textoLongo' | 'numero' | 'moeda' | 'linhas';

export type LinhaCabecalho = 'cliente' | 'documento' | 'endereco' | 'contato' | 'telefone' | 'email' | 'telefoneEmail' | 'acompanhamento' | 'orcamento';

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
    /** Linhas do cabeçalho na ordem do modelo (ausente = todas). */
    cabecalho?: LinhaCabecalho[];
    rotulos?: { documento?: string; endereco?: string; telefoneEmail?: string };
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
  introducao: string[];
  titulo: string;
  escopo: Bloco[];
  caixa: { texto: string; destaque: boolean }[];
  observacoes: Bloco[];
  tituloTermos: string;
  termos: Bloco[];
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

/** Orçamento já gerado neste atendimento (fica salvo: dá para baixar e reenviar). */
export interface ItemAtendimento {
  numero: string;
  cliente: string;
  modelo: string;
  sigla: string;
  valorCentavos: number;
  atendente: string;
  criadoEm: string;
  pdfUrl: string;
  /** Página com o PDF (PDF.js) para abrir dentro da Kentro. */
  verUrl: string;
  nomeArquivo: string;
  mensagem: string;
  gravadoNoCrm: boolean;
  enviadoEm: string | null;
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
