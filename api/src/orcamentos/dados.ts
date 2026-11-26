import { ConteudoModelo } from '../modelos/tipos';

/** O que o atendente preenche: cabeçalho (igual em todos os modelos), campos do modelo e caixa de preço. */
export interface DadosOrcamento {
  cabecalho: {
    cliente: string;
    documento: string;
    endereco: string;
    contato: string;
    telefone?: string;
    email?: string;
    acompanhamento?: string;
  };
  campos: Record<string, string>;
  preco: {
    valorCentavos: number;
    pagamento: string;
    validadeDias?: number | null;
    horario?: string;
  };
}

const MOEDA = /^(\d{1,3}(\.\d{3})*|\d+)(,\d{1,2})?$/;

/** "1300" / "1.300" / "1300,5" → 130050 centavos. null se não for um valor. */
export function centavosDe(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/i, '');
  if (!MOEDA.test(t)) return null;
  const [inteiro, decimais = ''] = t.replace(/\./g, '').split(',');
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
}

const formatoMoeda = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 130050 → "1.300,50" (sem o "R$", que já está no texto do modelo). */
export const moeda = (centavos: number) => formatoMoeda.format(centavos / 100);

const limpo = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+$/g, '').replace(/^\s+/g, '').slice(0, max) : '');

/**
 * Confere e normaliza. Devolve os dados limpos e a lista de problemas, escritos para o atendente.
 * Campos de moeda saem no formato "1.300,00"; números, só com dígitos.
 */
export function validarDados(conteudo: ConteudoModelo, bruto: DadosOrcamento): { dados: DadosOrcamento; erros: string[] } {
  const erros: string[] = [];
  const cab = bruto.cabecalho ?? ({} as DadosOrcamento['cabecalho']);
  const rot = conteudo.rotulos ?? {};
  const cabecalho = {
    cliente: limpo(cab.cliente, 160),
    documento: limpo(cab.documento, 40),
    endereco: limpo(cab.endereco, 300),
    contato: limpo(cab.contato, 160),
    telefone: limpo(cab.telefone, 40),
    email: limpo(cab.email, 160),
    acompanhamento: limpo(cab.acompanhamento, 160),
  };
  if (!cabecalho.cliente) erros.push('Preencha o nome completo ou a razão social.');
  if (!cabecalho.documento) erros.push(`Preencha o ${rot.documento ?? 'CPF ou CNPJ'}.`);
  else if (!/^[\d.\-/\s]{11,20}$/.test(cabecalho.documento) || ![11, 14].includes(cabecalho.documento.replace(/\D/g, '').length)) {
    erros.push(`${rot.documento ?? 'CPF ou CNPJ'} inválido: use 11 dígitos (CPF) ou 14 (CNPJ).`);
  }
  if (!cabecalho.endereco) erros.push(`Preencha o ${(rot.endereco ?? 'endereço da detecção').toLowerCase()}.`);
  if (!cabecalho.contato) erros.push('Preencha o contato (nome e telefone de quem atende).');
  if (cabecalho.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cabecalho.email)) erros.push('E-mail inválido.');

  const campos: Record<string, string> = {};
  for (const campo of conteudo.campos) {
    let valor = typeof bruto.campos?.[campo.chave] === 'string' ? bruto.campos[campo.chave] : '';
    valor = campo.tipo === 'linhas' || campo.tipo === 'textoLongo' ? valor.split('\n').map((l) => l.trim()).filter(Boolean).join('\n').slice(0, 2000) : limpo(valor, 300);
    if (!valor) {
      if (campo.obrigatorio) erros.push(`Preencha "${campo.rotulo}".`);
      campos[campo.chave] = '';
      continue;
    }
    if (campo.tipo === 'moeda') {
      const c = centavosDe(valor);
      if (c == null) {
        erros.push(`"${campo.rotulo}": valor em reais inválido (ex.: 1.300,00).`);
        continue;
      }
      valor = moeda(c);
    } else if (campo.tipo === 'numero') {
      if (!/^\d{1,6}$/.test(valor)) {
        erros.push(`"${campo.rotulo}": use só números inteiros.`);
        continue;
      }
      valor = String(Number(valor));
    }
    campos[campo.chave] = valor;
  }

  const p = bruto.preco ?? ({} as DadosOrcamento['preco']);
  const valorCentavos = Number(p.valorCentavos);
  if (!Number.isInteger(valorCentavos) || valorCentavos <= 0) erros.push('Informe o valor do serviço.');
  else if (valorCentavos > 100_000_000) erros.push('Valor do serviço alto demais. Confira.');
  const pagamento = limpo(p.pagamento, 400);
  if (!pagamento) erros.push('Preencha a forma e a data de pagamento.');
  let validadeDias: number | null = p.validadeDias == null || (p.validadeDias as unknown) === '' ? null : Number(p.validadeDias);
  if (validadeDias != null && (!Number.isInteger(validadeDias) || validadeDias < 1 || validadeDias > 365)) {
    erros.push('Validade da proposta: de 1 a 365 dias, ou em branco.');
    validadeDias = null;
  }

  return {
    dados: { cabecalho, campos, preco: { valorCentavos: Number.isInteger(valorCentavos) ? valorCentavos : 0, pagamento, validadeDias, horario: limpo(p.horario, 200) } },
    erros,
  };
}
