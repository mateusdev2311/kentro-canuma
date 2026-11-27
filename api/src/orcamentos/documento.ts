import { ENCERRAMENTO, INSTITUCIONAL } from '../modelos/textos';
import { ConteudoModelo, LinhaCabecalho, LinhaCaixa } from '../modelos/tipos';
import { DadosOrcamento, moeda } from './dados';

export type TipoBloco = 'item' | 'subitem' | 'subtitulo' | 'paragrafo';

export interface Bloco {
  tipo: TipoBloco;
  texto: string;
}

/**
 * O orçamento já montado, sem formatação de página. É o que a prévia mostra na tela e o que o PDF desenha:
 * os dois saem desta mesma estrutura, então o que o atendente confere é o que o cliente recebe.
 */
export interface Documento {
  numero: string;
  /** "São Paulo, 26 de novembro de 2026". */
  local: string;
  cabecalho: { rotulo: string; valor: string }[];
  institucional: { titulo: string; paragrafos: string[]; chamada: string } | null;
  introducao: string[];
  titulo: string;
  escopo: Bloco[];
  /** Linhas da caixa de preço; a que tem o valor sai em destaque. */
  caixa: { texto: string; destaque: boolean }[];
  observacoes: Bloco[];
  tituloTermos: string;
  termos: Bloco[];
  encerramento: string;
  assinatura: { nome: string; linhas: string[] };
}

export interface ContextoDocumento {
  numero: string;
  data: Date;
  atendenteNome: string;
  /** E-mail e telefones padrão da assinatura (quando o modelo não traz os dele). */
  emailAtendente: string;
  telefones: string;
}

/** Ordem padrão (modelos novos criados na Gestão sem ordem própria). */
export const CABECALHO_PADRAO: LinhaCabecalho[] = ['cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'acompanhamento', 'orcamento'];
const CAIXA_PADRAO: LinhaCaixa[] = ['valor', 'extras', 'pagamento', 'validade', 'horario'];

const dataLonga = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long', year: 'numeric' });

/** Troca {{chave}} pelo valor; placeholder sem valor some (e os espaços em volta são arrumados). */
export function substituir(texto: string, valores: Record<string, string>): string {
  return texto
    .replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/g, (_, chave: string) => valores[chave] ?? '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([,;])/g, '$1')
    .trim();
}

/** Linhas do modelo → blocos ("## " subtítulo, "> " parágrafo, "- " subitem, "{{lista}}" expande). */
function blocos(linhas: string[], valores: Record<string, string>, listas: Set<string>): Bloco[] {
  const saida: Bloco[] = [];
  for (const linha of linhas) {
    const so = /^\{\{\s*([a-z0-9_]+)\s*\}\}$/.exec(linha.trim());
    if (so && listas.has(so[1])) {
      for (const item of (valores[so[1]] ?? '').split('\n').filter(Boolean)) saida.push({ tipo: 'item', texto: item });
      continue;
    }
    let tipo: TipoBloco = 'item';
    let texto = linha;
    if (linha.startsWith('## ')) [tipo, texto] = ['subtitulo', linha.slice(3)];
    else if (linha.startsWith('> ')) [tipo, texto] = ['paragrafo', linha.slice(2)];
    else if (linha.startsWith('- ')) [tipo, texto] = ['subitem', linha.slice(2)];
    texto = substituir(texto, valores);
    if (texto) saida.push({ tipo, texto });
  }
  return saida;
}

export function montarDocumento(conteudo: ConteudoModelo, dados: DadosOrcamento, ctx: ContextoDocumento): Documento {
  const valores: Record<string, string> = { ...dados.campos, email_atendente: ctx.emailAtendente };
  const listas = new Set(conteudo.campos.filter((c) => c.tipo === 'linhas').map((c) => c.chave));
  const rot = conteudo.rotulos ?? {};
  const c = dados.cabecalho;

  const linhaCabecalho: Record<LinhaCabecalho, { rotulo: string; valor: string }> = {
    cliente: { rotulo: 'Cliente', valor: c.cliente },
    documento: { rotulo: rot.documento ?? 'Documento', valor: c.documento },
    endereco: { rotulo: rot.endereco ?? 'Endereço', valor: c.endereco },
    contato: { rotulo: 'Contato', valor: c.contato },
    telefone: { rotulo: 'Telefone', valor: c.telefone ?? '' },
    email: { rotulo: 'E-mail', valor: c.email ?? '' },
    telefoneEmail: { rotulo: rot.telefoneEmail ?? 'Telefone e E-mail', valor: [c.telefone, c.email].filter(Boolean).join(' / ') },
    acompanhamento: { rotulo: 'Acompanhamento', valor: c.acompanhamento ?? '' },
    orcamento: { rotulo: 'Orçamento', valor: ctx.numero },
  };
  const cabecalho = (conteudo.cabecalho ?? CABECALHO_PADRAO).map((l) => linhaCabecalho[l]).filter((l) => l?.valor);

  const cx = conteudo.caixa;
  const linhasCaixa: Record<LinhaCaixa, { texto: string; destaque: boolean }[]> = {
    valor: [{ texto: substituir(`${cx.rotuloValor} R$ ${moeda(dados.preco.valorCentavos)} ${cx.complementoValor ?? ''}`, valores), destaque: true }],
    extras: (cx.extras ?? []).map((e) => ({ texto: substituir(e, valores), destaque: false })),
    pagamento: [{ texto: `Condições de Pagamento: ${dados.preco.pagamento}`, destaque: false }],
    validade: dados.preco.validadeDias ? [{ texto: `Validade da Proposta: ${dados.preco.validadeDias} dias`, destaque: false }] : [],
    horario: dados.preco.horario ? [{ texto: dados.preco.horario, destaque: false }] : [],
  };
  const caixa = (cx.ordem ?? CAIXA_PADRAO).flatMap((l) => linhasCaixa[l] ?? []).filter((l) => l.texto && !/R\$\s*$/.test(l.texto));

  const inst = conteudo.institucional ? INSTITUCIONAL[conteudo.institucional] : null;

  return {
    numero: ctx.numero,
    local: `São Paulo, ${dataLonga.format(ctx.data)}`,
    cabecalho,
    institucional: inst ? { titulo: inst.titulo, paragrafos: inst.paragrafos, chamada: inst.chamada } : null,
    introducao: (conteudo.introducao ?? []).map((t) => substituir(t, valores)).filter(Boolean),
    titulo: substituir(conteudo.titulo, valores),
    escopo: blocos(conteudo.escopo, valores, listas),
    caixa,
    observacoes: blocos(conteudo.observacoes, valores, listas),
    tituloTermos: conteudo.tituloTermos,
    termos: blocos(conteudo.termos, valores, listas),
    encerramento: conteudo.encerramento ?? ENCERRAMENTO,
    assinatura: {
      nome: ctx.atendenteNome,
      linhas: ['www.canuma.com.br', conteudo.assinatura?.email ?? ctx.emailAtendente, conteudo.assinatura?.telefones ?? ctx.telefones, 'facebook.com/canumaagua'].filter(Boolean),
    },
  };
}
