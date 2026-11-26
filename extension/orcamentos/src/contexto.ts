import type { Omni } from '../../comum/omni';
import type { Cabecalho, Contexto, Formulario, Modelo, OportunidadeResumo } from './tipos';

// Campos dos formulários da oportunidade (funil Qualificação), lidos no MCP Kentro Canumã em 26/11/2026.
export const CAMPO = {
  nome: '00c8caa0',
  documento: 'bec364d0',
  endereco: 'e11826b0',
  telefone: 'b4d87be0',
  email: 'b69c4bf0',
  cidade: '5c8acc30',
  estado: '62cf6970',
  /** "Foi colocado o valor do trabalho no CRM?" (lista Sim/Não). */
  valorNoCrm: '1b7cb670',
} as const;

const texto = (v: unknown) => (v == null ? '' : typeof v === 'object' && 'value' in (v as object) ? String((v as { value: unknown }).value ?? '') : String(v)).trim();

/** "5511985225551" → "(11) 98522-5551". Outros formatos passam como vieram. */
export function telefoneBonito(bruto: string | undefined | null): string {
  const d = (bruto ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return (bruto ?? '').trim();
}

/** As respostas dos formulários da oportunidade, pelo id do campo (o formato varia entre versões). */
function formsdataDe(op: unknown): Record<string, unknown> {
  const o = (op ?? {}) as Record<string, unknown>;
  const fd = (o.formsdata ?? (o.data as Record<string, unknown> | undefined)?.formsdata ?? o.formsData) as unknown;
  if (Array.isArray(fd)) return Object.fromEntries(fd.map((x: { id?: string; key?: string; value?: unknown }) => [String(x.id ?? x.key), x.value]));
  return (fd as Record<string, unknown>) ?? {};
}

async function oportunidadeCompleta(omni: Omni, id: number): Promise<{ forms: Record<string, unknown>; titulo: string; email: string }> {
  // A REST da instância traz os formulários; o crm.get (normalizado) não traz.
  if (omni.data?.request) {
    try {
      const r = await omni.data.request(`opportunities/${id}`, 'GET');
      const forms = formsdataDe(r);
      const o = (r ?? {}) as Record<string, unknown>;
      return { forms, titulo: texto(o.title), email: texto(o.mainmail ?? o.mainMail) };
    } catch {
      // sem permissão ou recurso fora da lista: segue com o crm.get
    }
  }
  try {
    const o = await omni.crm.get(id);
    return { forms: {}, titulo: texto(o.title), email: texto(o.mainMail) };
  } catch {
    return { forms: {}, titulo: '', email: '' };
  }
}

/** Lê o atendimento aberto e o que já dá para preencher (formulários que a Bruna preencheu, contato). */
export async function carregarContexto(omni: Omni, oportunidadeEscolhida?: number | null): Promise<Contexto> {
  const chat = await omni.chats.getSelected().catch(() => null);
  let oportunidades: OportunidadeResumo[] = [];
  let oportunidadeId: number | null = null;
  try {
    const painel = await omni.chatPanel?.get();
    oportunidades = (painel?.opportunities ?? []).map((o) => ({ id: o.id, titulo: texto(o.title) || `Oportunidade ${o.id}` }));
    oportunidadeId = painel?.opportunityId ?? oportunidades[0]?.id ?? null;
  } catch {
    // painel indisponível nesta tela: sem oportunidade
  }
  if (oportunidadeEscolhida && oportunidades.some((o) => o.id === oportunidadeEscolhida)) oportunidadeId = oportunidadeEscolhida;

  const nomeContato = texto(chat?.contact?.name);
  const telefone = texto(chat?.contact?.phone);
  const preenchido: Partial<Cabecalho> = {
    cliente: nomeContato,
    contato: [nomeContato, telefoneBonito(telefone)].filter(Boolean).join(' '),
    telefone: telefoneBonito(telefone),
  };
  if (oportunidadeId) {
    const op = await oportunidadeCompleta(omni, oportunidadeId);
    const f = op.forms;
    const endereco = [texto(f[CAMPO.endereco]), [texto(f[CAMPO.cidade]), texto(f[CAMPO.estado])].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
    Object.assign(preenchido, {
      cliente: texto(f[CAMPO.nome]) || nomeContato || op.titulo,
      documento: texto(f[CAMPO.documento]),
      endereco,
      telefone: telefoneBonito(texto(f[CAMPO.telefone]) || telefone),
      email: texto(f[CAMPO.email]) || op.email,
    });
  }
  return { chatId: chat?.id ?? null, telefone, oportunidades, oportunidadeId, preenchido };
}

const VAZIO: Cabecalho = { cliente: '', documento: '', endereco: '', contato: '', telefone: '', email: '', acompanhamento: '' };

/** Formulário novo para um modelo: cabeçalho do atendimento + padrões do modelo. */
export function formularioNovo(modelo: Modelo, preenchido: Partial<Cabecalho>): Formulario {
  const cx = modelo.conteudo.caixa;
  return {
    modeloId: modelo.id,
    cabecalho: { ...VAZIO, ...Object.fromEntries(Object.entries(preenchido).filter(([, v]) => v)) },
    campos: Object.fromEntries(modelo.conteudo.campos.map((c) => [c.chave, c.padrao ?? ''])),
    preco: { valor: '', pagamento: cx.pagamento, validadeDias: cx.validadeDias ? String(cx.validadeDias) : '', horario: cx.horario },
  };
}

/** "1.300,00" / "1300" / "R$ 890,5" → centavos; null se não for valor. */
export function centavosDe(textoValor: string): number | null {
  const t = textoValor.trim().replace(/^R\$\s*/i, '');
  if (!/^(\d{1,3}(\.\d{3})*|\d+)(,\d{1,2})?$/.test(t)) return null;
  const [inteiro, decimais = ''] = t.replace(/\./g, '').split(',');
  return Number(inteiro) * 100 + Number(decimais.padEnd(2, '0'));
}

/** Corpo do pedido ao serviço (previa e geração). */
export function pedidoDe(f: Formulario, ctx: Contexto) {
  return {
    modeloId: f.modeloId,
    oportunidadeId: ctx.oportunidadeId,
    chatId: ctx.chatId,
    contatoTelefone: ctx.telefone || null,
    cabecalho: f.cabecalho,
    campos: f.campos,
    preco: {
      valorCentavos: centavosDe(f.preco.valor) ?? 0,
      pagamento: f.preco.pagamento,
      validadeDias: f.preco.validadeDias.trim() ? Number(f.preco.validadeDias) : null,
      horario: f.preco.horario,
    },
  };
}

// ── Rascunho por atendimento (omni.storage, por usuário e dispositivo) ─────────────
const VALIDADE_RASCUNHO_MS = 7 * 24 * 60 * 60 * 1000;
const chaveRascunho = (chatId: number | null) => `rascunho:v1:${chatId ?? 'sem-chat'}`;

export async function lerRascunho(omni: Omni, chatId: number | null): Promise<Formulario | null> {
  try {
    const r = (await omni.storage.get(chaveRascunho(chatId))) as { em?: number; formulario?: Formulario } | null;
    if (!r?.formulario || !r.em || Date.now() - r.em > VALIDADE_RASCUNHO_MS) return null;
    return r.formulario;
  } catch {
    return null;
  }
}

export function gravarRascunho(omni: Omni, chatId: number | null, formulario: Formulario): void {
  Promise.resolve(omni.storage.set(chaveRascunho(chatId), { em: Date.now(), formulario })).catch(() => {});
}

export function apagarRascunho(omni: Omni, chatId: number | null): void {
  Promise.resolve(omni.storage.remove(chaveRascunho(chatId))).catch(() => {});
}
