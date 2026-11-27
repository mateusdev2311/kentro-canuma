import { CampoModelo, ConteudoModelo, LinhaCabecalho, LinhaCaixa, TipoCampo } from './tipos';

const TIPOS: TipoCampo[] = ['texto', 'textoLongo', 'numero', 'moeda', 'linhas'];
const LINHAS_CABECALHO: LinhaCabecalho[] = ['cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'telefoneEmail', 'acompanhamento', 'orcamento'];
const LINHAS_CAIXA: LinhaCaixa[] = ['valor', 'extras', 'pagamento', 'validade', 'horario'];
/** Chaves reservadas: o cabeçalho e a caixa de preço já usam esses nomes. */
const RESERVADAS = new Set(['email_atendente', 'cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'acompanhamento', 'valor', 'pagamento', 'validade', 'horario']);

const texto = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const listaDeTextos = (v: unknown, maxItens: number, maxTexto: number): v is string[] =>
  Array.isArray(v) && v.length <= maxItens && v.every((t) => texto(t, maxTexto));

/** Placeholders {{x}} usados nos textos. */
export function placeholders(conteudo: ConteudoModelo): Set<string> {
  const todos = [
    conteudo.titulo,
    ...(conteudo.introducao ?? []),
    ...conteudo.escopo,
    ...conteudo.observacoes,
    ...conteudo.termos,
    conteudo.caixa.complementoValor ?? '',
    ...(conteudo.caixa.extras ?? []),
  ].join('\n');
  return new Set([...todos.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/g)].map((m) => m[1]));
}

/** Confere o conteúdo editado na Gestão. Devolve a lista de problemas (vazia = válido). */
export function validarConteudo(bruto: unknown): string[] {
  const erros: string[] = [];
  const c = bruto as Partial<ConteudoModelo> | null;
  if (!c || typeof c !== 'object') return ['Conteúdo do modelo ausente.'];
  if (!texto(c.titulo, 300) || !c.titulo.trim()) erros.push('Título obrigatório (até 300 caracteres).');
  if (!(c.institucional === null || c.institucional === 'programa' || c.institucional === 'gestao' || c.institucional === 'gestao_online')) {
    erros.push('Bloco institucional inválido.');
  }
  if (c.cabecalho != null && (!Array.isArray(c.cabecalho) || c.cabecalho.length > 12 || !c.cabecalho.every((l) => LINHAS_CABECALHO.includes(l)))) {
    erros.push('Linhas do cabeçalho inválidas.');
  }
  if (c.introducao != null && !listaDeTextos(c.introducao, 10, 2000)) erros.push('Introdução: até 10 parágrafos de até 2.000 caracteres.');
  if (c.encerramento != null && !texto(c.encerramento, 1000)) erros.push('Encerramento inválido.');
  if (c.assinatura != null && (typeof c.assinatura !== 'object' || !texto(c.assinatura.email, 120) || !texto(c.assinatura.telefones, 120))) {
    erros.push('Assinatura inválida (e-mail e telefones).');
  }
  if (!listaDeTextos(c.escopo, 80, 2000)) erros.push('Escopo: até 80 linhas de até 2.000 caracteres.');
  if (!listaDeTextos(c.observacoes, 40, 2000)) erros.push('Observações: até 40 linhas de até 2.000 caracteres.');
  if (!listaDeTextos(c.termos, 60, 3000)) erros.push('Termos: até 60 parágrafos de até 3.000 caracteres.');
  if (!texto(c.tituloTermos, 200)) erros.push('Título dos termos inválido.');
  if (c.rotulos != null && (typeof c.rotulos !== 'object' || !Object.values(c.rotulos).every((v) => v == null || texto(v, 40)))) {
    erros.push('Rótulos do cabeçalho inválidos.');
  }

  const cx = c.caixa;
  if (!cx || typeof cx !== 'object') erros.push('Caixa de preço ausente.');
  else {
    if (!texto(cx.rotuloValor, 60) || !cx.rotuloValor.trim()) erros.push('Rótulo do valor obrigatório.');
    if (!texto(cx.pagamento, 400)) erros.push('Condições de pagamento inválidas.');
    if (!texto(cx.horario, 200)) erros.push('Horário inválido.');
    if (!(cx.validadeDias === null || (Number.isInteger(cx.validadeDias) && cx.validadeDias > 0 && cx.validadeDias <= 365))) erros.push('Validade: dias entre 1 e 365, ou vazia.');
    if (cx.complementoValor != null && !texto(cx.complementoValor, 200)) erros.push('Complemento do valor inválido.');
    if (cx.extras != null && !listaDeTextos(cx.extras, 6, 200)) erros.push('Linhas extras da caixa: até 6, de até 200 caracteres.');
    if (cx.ordem != null && (!Array.isArray(cx.ordem) || !cx.ordem.every((l) => LINHAS_CAIXA.includes(l)))) erros.push('Ordem da caixa de preço inválida.');
  }

  const campos = c.campos;
  if (!Array.isArray(campos) || campos.length > 20) erros.push('Campos: até 20.');
  else {
    const vistos = new Set<string>();
    campos.forEach((campo: CampoModelo, i) => {
      const n = `Campo ${i + 1}`;
      if (!campo || typeof campo !== 'object') return erros.push(`${n}: inválido.`);
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(String(campo.chave))) erros.push(`${n}: a chave usa só minúsculas, números e "_".`);
      else if (RESERVADAS.has(campo.chave)) erros.push(`${n}: a chave "${campo.chave}" é reservada.`);
      else if (vistos.has(campo.chave)) erros.push(`${n}: chave "${campo.chave}" repetida.`);
      vistos.add(campo.chave);
      if (!texto(campo.rotulo, 80) || !campo.rotulo.trim()) erros.push(`${n}: rótulo obrigatório.`);
      if (!TIPOS.includes(campo.tipo)) erros.push(`${n}: tipo inválido.`);
      if (campo.padrao != null && !texto(campo.padrao, 2000)) erros.push(`${n}: valor inicial inválido.`);
      if (campo.ajuda != null && !texto(campo.ajuda, 200)) erros.push(`${n}: ajuda inválida.`);
    });
  }

  if (erros.length === 0) {
    const definidos = new Set([...(c.campos ?? []).map((x) => x.chave), 'email_atendente']);
    const soltos = [...placeholders(c as ConteudoModelo)].filter((p) => !definidos.has(p));
    if (soltos.length) erros.push(`Os textos usam {{${soltos.join('}}, {{')}}}, que não ${soltos.length === 1 ? 'é campo' : 'são campos'} do modelo.`);
  }
  return erros;
}
