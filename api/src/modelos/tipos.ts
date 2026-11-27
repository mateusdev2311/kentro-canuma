/** Tipos de campo próprio de um modelo (além do cabeçalho e da caixa de preço, que são iguais em todos). */
export type TipoCampo = 'texto' | 'textoLongo' | 'numero' | 'moeda' | 'linhas';

export interface CampoModelo {
  /** Usado como {{chave}} nos textos do modelo. Só minúsculas, números e "_". */
  chave: string;
  rotulo: string;
  tipo: TipoCampo;
  obrigatorio?: boolean;
  /** Valor inicial no formulário. Moeda no formato "1.300,00"; linhas separadas por quebra de linha. */
  padrao?: string;
  ajuda?: string;
}

/** Linhas do cabeçalho do cliente. "telefoneEmail" é a linha única "Telefone e E-mail" de alguns modelos. */
export type LinhaCabecalho = 'cliente' | 'documento' | 'endereco' | 'contato' | 'telefone' | 'email' | 'telefoneEmail' | 'acompanhamento' | 'orcamento';

/** Linhas da caixa de preço, na ordem em que aparecem. */
export type LinhaCaixa = 'valor' | 'extras' | 'pagamento' | 'validade' | 'horario';

export type Institucional = 'programa' | 'gestao' | 'gestao_online';

/**
 * Texto de um modelo. Nas listas (escopo, observações, termos), cada linha é um item com marcador, com estas exceções:
 *   "## texto" → subtítulo;  "> texto" → parágrafo sem marcador;  "- texto" → subitem;
 *   "{{chave}}" sozinho, de um campo do tipo "linhas" → um item para cada linha preenchida.
 * {{chave}} em qualquer texto vira o valor do campo; {{email_atendente}} vira o e-mail comercial de quem gerou.
 */
export interface ConteudoModelo {
  /** Ex.: "PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS DE CONSUMO ALTO DE ÁGUA". */
  titulo: string;
  /** Bloco "Conheça…" (três redações, como nos .docx) ou nenhum. */
  institucional: Institucional | null;
  /** Linhas do cabeçalho, na ordem do modelo. Ausente = ordem padrão. */
  cabecalho?: LinhaCabecalho[];
  /** Rótulos diferentes no cabeçalho (ex.: Gás usa "CNPJ" e "Endereço da obra"). */
  rotulos?: { documento?: string; endereco?: string; telefoneEmail?: string };
  /** Parágrafos antes do título da proposta. */
  introducao?: string[];
  escopo: string[];
  campos: CampoModelo[];
  caixa: {
    /** Como no modelo, com a pontuação dele: "Taxa:", "Valor", "Valor dos testes:"… */
    rotuloValor: string;
    /** Texto logo depois do valor, ex.: "{{descricao_valor}}". */
    complementoValor?: string;
    /** Linhas a mais na caixa, ex.: "Valor da ART: R$ {{valor_art}}". */
    extras?: string[];
    pagamento: string;
    /** null = o modelo original não informa validade. */
    validadeDias: number | null;
    horario: string;
    /** Ordem das linhas. Ausente = valor, extras, pagamento, validade, horário. */
    ordem?: LinhaCaixa[];
  };
  observacoes: string[];
  tituloTermos: string;
  termos: string[];
  /** "A Canumã agradece o contato…" como está no modelo. */
  encerramento?: string;
  /** E-mail e telefones da assinatura como estão no modelo (o nome é sempre o de quem gerou). */
  assinatura?: { email: string; telefones: string };
}

export interface ModeloInicial {
  id: string;
  sigla: string;
  nome: string;
  tipo: 'orcamento' | 'contrato';
  conteudo: ConteudoModelo;
}
