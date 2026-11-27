import { useEffect, useState } from 'preact/hooks';
import { Api, mensagemDeErro } from '../../comum/api';
import { Aviso, Carregando, Interruptor } from '../../comum/componentes';
import { haQuanto } from '../../comum/formato';
import { Icone } from '../../comum/icones';
import { avisar, Omni } from '../../comum/omni';

type TipoCampo = 'texto' | 'textoLongo' | 'numero' | 'moeda' | 'linhas';

interface CampoModelo {
  chave: string;
  rotulo: string;
  tipo: TipoCampo;
  obrigatorio?: boolean;
  padrao?: string;
  ajuda?: string;
}

interface Conteudo {
  titulo: string;
  institucional: 'programa' | 'gestao' | 'gestao_online' | null;
  rotulos?: { documento?: string; endereco?: string; telefoneEmail?: string };
  introducao?: string[];
  escopo: string[];
  campos: CampoModelo[];
  caixa: { rotuloValor: string; complementoValor?: string; extras?: string[]; pagamento: string; validadeDias: number | null; horario: string };
  observacoes: string[];
  tituloTermos: string;
  termos: string[];
  encerramento?: string;
  assinatura?: { email: string; telefones: string };
}

interface Modelo {
  id: string;
  sigla: string;
  nome: string;
  ativo: boolean;
  /** Original da Canumã (texto do .docx): só leitura; muda-se criando um modelo novo a partir dele. */
  original: boolean;
  versao: number;
  conteudo: Conteudo;
  atualizadoEm: string;
}

const TIPOS: { id: TipoCampo; nome: string }[] = [
  { id: 'texto', nome: 'Texto' },
  { id: 'textoLongo', nome: 'Texto longo' },
  { id: 'numero', nome: 'Número' },
  { id: 'moeda', nome: 'Valor (R$)' },
  { id: 'linhas', nome: 'Lista (uma por linha)' },
];

/** Linhas ↔ textarea: uma linha por item; parágrafos dos termos separados por linha em branco. */
const linhas = (t: string) => t.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
const paragrafos = (t: string) => t.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

/** Cria um modelo novo copiando o texto deste (é o caminho para mudar um original). */
function NovoModelo({ api, base, criado }: { api: Api; base: Modelo; criado: (m: Modelo) => void }) {
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState(base.sigla);
  const [erro, setErro] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const criar = async () => {
    setCriando(true);
    setErro(null);
    try {
      const m = await api<Modelo>('/modelos', { method: 'POST', body: { baseId: base.id, nome: nome.trim(), sigla: sigla.trim() } });
      avisar(`Modelo "${m.nome}" criado. Edite o texto e salve.`);
      criado(m);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setCriando(false);
    }
  };
  return (
    <section class="cg-novo">
      <h3 class="cg-sub">Criar novo modelo a partir deste</h3>
      <p class="kt-muted">O texto de "{base.nome}" é copiado para um modelo novo, que você edita à vontade. Este continua como está.</p>
      <div class="cg-editor-grade">
        <label class="kt-campo">
          <span>Nome do novo modelo</span>
          <input type="text" value={nome} placeholder={`${base.nome} (nova versão)`} onInput={(e) => setNome((e.target as HTMLInputElement).value)} />
        </label>
        <label class="kt-campo">
          <span>Sigla</span>
          <input type="text" value={sigla} onInput={(e) => setSigla((e.target as HTMLInputElement).value)} />
        </label>
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <button type="button" class="kt-botao kt-botao-secundario" disabled={criando || !nome.trim() || !sigla.trim()} onClick={criar}>
        <Icone nome="mais" tamanho={14} />
        {criando ? 'Criando…' : 'Criar modelo'}
      </button>
    </section>
  );
}

/** Exclusão do modelo: some da Gestão e dos atendentes; os orçamentos já gerados não mudam. */
function ExcluirModelo({ api, omni, modelo, excluido }: { api: Api; omni: Omni; modelo: Modelo; excluido: (id: string) => void }) {
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const excluir = async () => {
    const r = await omni.ui
      .confirm({
        title: `Excluir o modelo ${modelo.sigla}`,
        message:
          `"${modelo.nome}" deixa de aparecer na Gestão e para os atendentes, e não volta sozinho. ` +
          (modelo.original ? 'É um modelo original da Canumã (texto do Word). Se a ideia é só tirá-lo dos atendentes por um tempo, use "Aparece para os atendentes". ' : '') +
          'Os orçamentos já gerados com ele continuam com o PDF.',
        okLabel: 'Excluir',
        cancelLabel: 'Cancelar',
      })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setExcluindo(true);
    setErro(null);
    try {
      await api(`/modelos/${encodeURIComponent(modelo.id)}`, { method: 'DELETE' });
      avisar(`Modelo "${modelo.nome}" excluído.`);
      excluido(modelo.id);
    } catch (e) {
      setErro(mensagemDeErro(e));
      setExcluindo(false);
    }
  };
  return (
    <section class="cg-novo cg-excluir-modelo">
      <h3 class="cg-sub">Excluir modelo</h3>
      <p class="kt-muted">Tira o modelo da Gestão e da lista dos atendentes. Os orçamentos já gerados com ele não mudam.</p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <button type="button" class="kt-botao kt-botao-perigo" disabled={excluindo} onClick={excluir}>
        <Icone nome="lixeira" tamanho={14} />
        {excluindo ? 'Excluindo…' : 'Excluir este modelo'}
      </button>
    </section>
  );
}

function Editor({
  api,
  omni,
  modelo,
  salvo,
  criado,
  excluido,
}: {
  api: Api;
  omni: Omni;
  modelo: Modelo;
  salvo: (m: Modelo) => void;
  criado: (m: Modelo) => void;
  excluido: (id: string) => void;
}) {
  const [nome, setNome] = useState(modelo.nome);
  const [sigla, setSigla] = useState(modelo.sigla);
  const [ativo, setAtivo] = useState(modelo.ativo);
  const [c, setC] = useState<Conteudo>(modelo.conteudo);
  const [escopo, setEscopo] = useState(modelo.conteudo.escopo.join('\n'));
  const [observacoes, setObservacoes] = useState(modelo.conteudo.observacoes.join('\n'));
  const [termos, setTermos] = useState(modelo.conteudo.termos.join('\n\n'));
  const [extras, setExtras] = useState((modelo.conteudo.caixa.extras ?? []).join('\n'));
  const [introducao, setIntroducao] = useState((modelo.conteudo.introducao ?? []).join('\n\n'));
  const [encerramento, setEncerramento] = useState(modelo.conteudo.encerramento ?? '');
  const [assinatura, setAssinatura] = useState(modelo.conteudo.assinatura ?? { email: '', telefones: '' });
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [versoes, setVersoes] = useState<{ versao: number; criadoEm: string; criadoPor: string | null }[]>([]);

  useEffect(() => {
    api<{ versoes: typeof versoes }>(`/modelos/${modelo.id}/versoes`).then((r) => setVersoes(r.versoes), () => setVersoes([]));
  }, [api, modelo.id, modelo.versao]);

  const caixa = (k: keyof Conteudo['caixa'], v: string | number | null) => setC({ ...c, caixa: { ...c.caixa, [k]: v } });
  const campo = (i: number, mudanca: Partial<CampoModelo>) => setC({ ...c, campos: c.campos.map((x, j) => (j === i ? { ...x, ...mudanca } : x)) });

  const salvarVisibilidade = async (v: boolean) => {
    setAtivo(v);
    try {
      salvo(await api<Modelo>(`/modelos/${modelo.id}`, { method: 'PUT', body: { ativo: v } }));
      avisar(v ? 'O modelo voltou a aparecer para os atendentes.' : 'O modelo não aparece mais para os atendentes.');
    } catch (e) {
      setAtivo(!v);
      setErros([mensagemDeErro(e)]);
    }
  };

  const salvar = async () => {
    const r = await omni.ui
      .confirm({ title: 'Salvar modelo', message: `Gravar a versão ${modelo.versao + 1} de "${nome}"? Os próximos orçamentos saem com ela; os já gerados continuam com a versão deles.`, okLabel: 'Salvar' })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setSalvando(true);
    setErros([]);
    const conteudo: Conteudo = {
      ...c,
      escopo: linhas(escopo),
      observacoes: linhas(observacoes),
      termos: paragrafos(termos),
      caixa: { ...c.caixa, extras: linhas(extras) },
      introducao: paragrafos(introducao),
      encerramento: encerramento.trim() || undefined,
      assinatura: assinatura.email.trim() || assinatura.telefones.trim() ? { email: assinatura.email.trim(), telefones: assinatura.telefones.trim() } : undefined,
      campos: c.campos.map((x) => ({ ...x, chave: x.chave.trim(), rotulo: x.rotulo.trim(), padrao: x.padrao || undefined, ajuda: x.ajuda || undefined })),
    };
    try {
      const m = await api<Modelo>(`/modelos/${modelo.id}`, { method: 'PUT', body: { nome, sigla, ativo, conteudo } });
      salvo(m);
      avisar(`Modelo salvo (versão ${m.versao}).`);
    } catch (e) {
      const lista = (e as { erros?: string[] }).erros;
      setErros(lista?.length ? lista : [mensagemDeErro(e)]);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div class="cg-editor">
      {modelo.original && (
        <Aviso tipo="info">
          Modelo original da Canumã, com o texto do Word. Ele não é alterado: para mudar alguma coisa, crie um novo modelo a partir dele (no fim desta página).
        </Aviso>
      )}
      <Interruptor ligado={ativo} mudar={modelo.original ? salvarVisibilidade : setAtivo}>
        Aparece para os atendentes
      </Interruptor>
      <fieldset class="cg-fieldset" disabled={modelo.original}>
      <div class="cg-editor-grade">
        <label class="kt-campo">
          <span>Nome</span>
          <input type="text" value={nome} onInput={(e) => setNome((e.target as HTMLInputElement).value)} />
        </label>
        <label class="kt-campo">
          <span>Sigla</span>
          <input type="text" value={sigla} onInput={(e) => setSigla((e.target as HTMLInputElement).value)} />
        </label>
      </div>

      <label class="kt-campo">
        <span>Introdução (antes do título)</span>
        <textarea rows={2} value={introducao} onInput={(e) => setIntroducao((e.target as HTMLTextAreaElement).value)} />
      </label>
      <label class="kt-campo">
        <span>Título da proposta</span>
        <input type="text" value={c.titulo} onInput={(e) => setC({ ...c, titulo: (e.target as HTMLInputElement).value })} />
      </label>
      <label class="kt-campo">
        <span>Bloco institucional</span>
        <select value={c.institucional ?? ''} onChange={(e) => setC({ ...c, institucional: ((e.target as HTMLSelectElement).value || null) as Conteudo['institucional'] })}>
          <option value="programa">Programa de Uso Eficiente de Água</option>
          <option value="gestao">Gestão de Consumo de Água (em tempo real)</option>
          <option value="gestao_online">Gestão de Consumo de Água (on line)</option>
          <option value="">Nenhum</option>
        </select>
      </label>
      <label class="kt-campo">
        <span>Escopo dos testes</span>
        <textarea rows={10} value={escopo} onInput={(e) => setEscopo((e.target as HTMLTextAreaElement).value)} />
        <small class="kt-campo-ajuda kt-muted">
          Uma linha por item. "## " no começo = subtítulo; "&gt; " = parágrafo sem marcador; "- " = subitem. Use {'{{chave}}'} para um campo do modelo.
        </small>
      </label>

      <h3 class="cg-sub">Campos que o atendente preenche</h3>
      <div class="kt-tabela-rolagem">
        <table class="kt-tabela cg-campos">
          <thead>
            <tr>
              <th>Chave</th>
              <th>Rótulo</th>
              <th>Tipo</th>
              <th>Obrigatório</th>
              <th>Valor inicial</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {c.campos.map((x, i) => (
              <tr key={i}>
                <td>
                  <input class="kt-entrada-tabela kt-codigo" value={x.chave} onInput={(e) => campo(i, { chave: (e.target as HTMLInputElement).value })} />
                </td>
                <td>
                  <input class="kt-entrada-tabela" value={x.rotulo} onInput={(e) => campo(i, { rotulo: (e.target as HTMLInputElement).value })} />
                </td>
                <td>
                  <select class="kt-entrada-tabela" value={x.tipo} onChange={(e) => campo(i, { tipo: (e.target as HTMLSelectElement).value as TipoCampo })}>
                    {TIPOS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input type="checkbox" checked={!!x.obrigatorio} onChange={(e) => campo(i, { obrigatorio: (e.target as HTMLInputElement).checked })} />
                </td>
                <td>
                  {x.tipo === 'linhas' || x.tipo === 'textoLongo' ? (
                    // Lista: um item por linha (um <input> apagaria as quebras de linha).
                    <textarea class="kt-entrada-tabela" rows={3} value={x.padrao ?? ''} onInput={(e) => campo(i, { padrao: (e.target as HTMLTextAreaElement).value })} />
                  ) : (
                    <input class="kt-entrada-tabela" value={x.padrao ?? ''} onInput={(e) => campo(i, { padrao: (e.target as HTMLInputElement).value })} />
                  )}
                </td>
                <td>
                  <button type="button" class="kt-botao kt-botao-perigo kt-botao-pequeno" aria-label="Remover campo" onClick={() => setC({ ...c, campos: c.campos.filter((_, j) => j !== i) })}>
                    <Icone nome="lixeira" tamanho={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" class="kt-botao kt-botao-fantasma kt-botao-pequeno" onClick={() => setC({ ...c, campos: [...c.campos, { chave: '', rotulo: '', tipo: 'texto' }] })}>
        <Icone nome="mais" tamanho={14} />
        Adicionar campo
      </button>

      <h3 class="cg-sub">Caixa de preço (valores iniciais)</h3>
      <div class="cg-editor-grade">
        <label class="kt-campo">
          <span>Rótulo do valor</span>
          <input type="text" value={c.caixa.rotuloValor} onInput={(e) => caixa('rotuloValor', (e.target as HTMLInputElement).value)} />
        </label>
        <label class="kt-campo">
          <span>Validade (dias)</span>
          <input
            type="text"
            inputMode="numeric"
            value={c.caixa.validadeDias ?? ''}
            onInput={(e) => {
              const v = (e.target as HTMLInputElement).value.trim();
              caixa('validadeDias', v ? Number(v) : null);
            }}
          />
        </label>
        <label class="kt-campo">
          <span>Condições de pagamento</span>
          <input type="text" value={c.caixa.pagamento} onInput={(e) => caixa('pagamento', (e.target as HTMLInputElement).value)} />
        </label>
        <label class="kt-campo">
          <span>Horário de execução</span>
          <input type="text" value={c.caixa.horario} onInput={(e) => caixa('horario', (e.target as HTMLInputElement).value)} />
        </label>
      </div>
      <label class="kt-campo">
        <span>Linhas a mais na caixa</span>
        <textarea rows={2} value={extras} onInput={(e) => setExtras((e.target as HTMLTextAreaElement).value)} />
      </label>

      <label class="kt-campo">
        <span>Observações depois da caixa de preço</span>
        <textarea rows={3} value={observacoes} onInput={(e) => setObservacoes((e.target as HTMLTextAreaElement).value)} />
      </label>
      <label class="kt-campo">
        <span>Título dos termos</span>
        <input type="text" value={c.tituloTermos} onInput={(e) => setC({ ...c, tituloTermos: (e.target as HTMLInputElement).value })} />
      </label>
      <label class="kt-campo">
        <span>Termos e condições</span>
        <textarea rows={12} value={termos} onInput={(e) => setTermos((e.target as HTMLTextAreaElement).value)} />
        <small class="kt-campo-ajuda kt-muted">Um parágrafo por bloco, separados por uma linha em branco. {'{{email_atendente}}'} vira o e-mail de quem gerou.</small>
      </label>
      <label class="kt-campo">
        <span>Encerramento</span>
        <textarea rows={2} value={encerramento} onInput={(e) => setEncerramento((e.target as HTMLTextAreaElement).value)} />
      </label>
      <div class="cg-editor-grade">
        <label class="kt-campo">
          <span>E-mail na assinatura</span>
          <input type="text" value={assinatura.email} onInput={(e) => setAssinatura({ ...assinatura, email: (e.target as HTMLInputElement).value })} />
        </label>
        <label class="kt-campo">
          <span>Telefones na assinatura</span>
          <input type="text" value={assinatura.telefones} onInput={(e) => setAssinatura({ ...assinatura, telefones: (e.target as HTMLInputElement).value })} />
        </label>
      </div>
      </fieldset>

      {erros.length > 0 && (
        <Aviso tipo="erro">
          <ul class="cg-erros">
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Aviso>
      )}
      {!modelo.original && (
        <div class="kt-linha-acoes">
          <button type="button" class="kt-botao" disabled={salvando} onClick={salvar}>
            {salvando ? 'Salvando…' : 'Salvar nova versão'}
          </button>
        </div>
      )}
      <NovoModelo api={api} base={modelo} criado={criado} />
      <ExcluirModelo api={api} omni={omni} modelo={modelo} excluido={excluido} />
      {versoes.length > 0 && (
        <p class="kt-muted cg-rodape">
          Versões: {versoes.map((v) => `v${v.versao} (${haQuanto(v.criadoEm)}${v.criadoPor ? `, usuário ${v.criadoPor}` : ', carga inicial'})`).join(' · ')}
        </p>
      )}
    </div>
  );
}

export function AbaModelos({ api, omni }: { api: Api; omni: Omni }) {
  const [modelos, setModelos] = useState<Modelo[] | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api<{ modelos: Modelo[] }>('/modelos/todos').then((r) => setModelos(r.modelos), (e) => setErro(mensagemDeErro(e)));
  }, [api]);

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!modelos) return <Carregando />;
  const atual = modelos.find((m) => m.id === aberto);

  return (
    <div class="cg-modelos">
      <ul class="cg-lista-modelos">
        {modelos.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              class={`cg-item-modelo${m.id === aberto ? ' cg-ativo' : ''}${m.ativo ? '' : ' cg-escondido'}`}
              aria-current={m.id === aberto ? 'true' : undefined}
              onClick={() => setAberto(m.id)}
            >
              <span class="cg-sigla">{m.sigla}</span>
              <span class="cg-item-textos">
                <span class="cg-item-nome">{m.nome}</span>
                <span class="cg-item-meta">
                  <span class={m.original ? 'cg-selo cg-selo-original' : 'cg-selo'}>{m.original ? 'Original' : `Versão ${m.versao}`}</span>
                  {!m.ativo && <span class="cg-selo cg-selo-escondido">Escondido</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div>
        {atual ? (
          <Editor
            key={`${atual.id}-${atual.versao}`}
            api={api}
            omni={omni}
            modelo={atual}
            salvo={(m) => setModelos(modelos.map((x) => (x.id === m.id ? m : x)))}
            criado={(m) => {
              setModelos([...modelos, m]);
              setAberto(m.id);
            }}
            excluido={(id) => {
              setModelos(modelos.filter((x) => x.id !== id));
              setAberto(null);
            }}
          />
        ) : (
          <p class="kt-muted">
            Escolha um modelo. Os originais da Canumã são só leitura: para mudar um texto, abra o modelo e crie um novo a partir dele. Modelos novos têm versão a cada
            gravação, e os orçamentos já gerados guardam a versão que usaram. Para excluir um modelo, abra-o e use "Excluir este modelo", no fim da página.
          </p>
        )}
      </div>
    </div>
  );
}
