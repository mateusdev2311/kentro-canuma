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

/**
 * Texto de um modelo. Nas listas (escopo, observações), cada linha é um item com marcador, com estas exceções:
 *   "## texto" → subtítulo;  "> texto" → parágrafo sem marcador;  "- texto" → subitem;
 *   "{{chave}}" sozinho, de um campo do tipo "linhas" → um item para cada linha preenchida.
 * {{chave}} em qualquer texto vira o valor do campo; {{email_atendente}} vira o e-mail comercial de quem gerou.
 */
export interface ConteudoModelo {
  /** Ex.: "PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS DE CONSUMO ALTO DE ÁGUA". */
  titulo: string;
  /** Bloco "Conheça o Programa…" (programa), "Conheça a Gestão de Consumo…" (gestao) ou nenhum. */
  institucional: 'programa' | 'gestao' | null;
  /** Rótulos diferentes no cabeçalho (ex.: Gás usa "CNPJ" e "Endereço da obra"). */
  rotulos?: { documento?: string; endereco?: string };
  escopo: string[];
  campos: CampoModelo[];
  caixa: {
    /** "Taxa", "Valor", "Valor dos testes", "Taxa por dia de trabalho"… */
    rotuloValor: string;
    /** Texto logo depois do valor, ex.: "{{descricao_valor}}". */
    complementoValor?: string;
    /** Linhas a mais na caixa, ex.: "Valor da ART: R$ {{valor_art}}". */
    extras?: string[];
    pagamento: string;
    /** null = o modelo original não informa validade. */
    validadeDias: number | null;
    horario: string;
  };
  observacoes: string[];
  tituloTermos: string;
  termos: string[];
}

export interface ModeloInicial {
  id: string;
  sigla: string;
  nome: string;
  tipo: 'orcamento' | 'contrato';
  conteudo: ConteudoModelo;
}
