import { ComponentChildren } from 'preact';
import { BotaoCopiar } from '../../comum/componentes';
import { dinheiro } from '../../comum/formato';
import { Icone } from '../../comum/icones';
import { centavosDe } from './contexto';
import type { Bloco, Cabecalho, CampoModelo, Contexto, Documento, Formulario, ItemAtendimento, Modelo } from './tipos';

// ── 1. Escolher o modelo (seletor) ─────────────────────────────────────────────
export function SeletorModelo({ modelos, atual, escolher }: { modelos: Modelo[]; atual: string | null; escolher: (m: Modelo) => void }) {
  return (
    <label class="kt-campo co-campo co-seletor">
      <span>Modelo de orçamento</span>
      <select
        value={atual ?? ''}
        onChange={(e) => {
          const m = modelos.find((x) => x.id === (e.target as HTMLSelectElement).value);
          if (m) escolher(m);
        }}
      >
        <option value="" disabled>
          Escolha o modelo…
        </option>
        {modelos.map((m) => (
          <option key={m.id} value={m.id}>
            {m.sigla} — {m.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

// ── 2. Preencher ───────────────────────────────────────────────────────────────
function Campo({
  rotulo,
  obrigatorio,
  ajuda,
  children,
  largo,
}: {
  rotulo: string;
  obrigatorio?: boolean;
  ajuda?: string;
  children: ComponentChildren;
  largo?: boolean;
}) {
  return (
    <label class={`kt-campo co-campo${largo ? ' co-campo-largo' : ''}`}>
      <span>
        {rotulo}
        {obrigatorio && <em class="co-obrigatorio"> *</em>}
      </span>
      {children}
      {ajuda && <small class="kt-campo-ajuda kt-muted">{ajuda}</small>}
    </label>
  );
}

const valorDe = (e: Event) => (e.target as HTMLInputElement | HTMLTextAreaElement).value;

/** Total de banheiros do Diagnóstico de condomínio, a partir dos outros campos. */
function totalBanheiros(c: Record<string, string>): string | null {
  const fatores = ['torres', 'andares', 'aptos_por_andar', 'banheiros_por_apto'];
  if (fatores.some((k) => !/^\d+$/.test((c[k] ?? '').trim()))) return null;
  return String(fatores.reduce((total, k) => total * Number(c[k]), 1) + (Number(c.banheiros_area_comum) || 0));
}

function CampoProprio({ campo, valor, mudar }: { campo: CampoModelo; valor: string; mudar: (v: string) => void }) {
  if (campo.tipo === 'linhas' || campo.tipo === 'textoLongo') {
    return (
      <Campo rotulo={campo.rotulo} obrigatorio={campo.obrigatorio} ajuda={campo.ajuda} largo>
        <textarea rows={4} value={valor} onInput={(e) => mudar(valorDe(e))} />
      </Campo>
    );
  }
  return (
    <Campo rotulo={campo.rotulo} obrigatorio={campo.obrigatorio} ajuda={campo.ajuda}>
      <input
        type="text"
        inputMode={campo.tipo === 'numero' ? 'numeric' : campo.tipo === 'moeda' ? 'decimal' : 'text'}
        value={valor}
        placeholder={campo.tipo === 'moeda' ? '0,00' : undefined}
        onInput={(e) => mudar(valorDe(e))}
      />
    </Campo>
  );
}

export function Preencher({
  modelo,
  formulario,
  mudar,
  ctx,
  trocarOportunidade,
}: {
  modelo: Modelo;
  formulario: Formulario;
  mudar: (f: Formulario) => void;
  ctx: Contexto;
  trocarOportunidade: (id: number) => void;
}) {
  const rot = modelo.conteudo.rotulos ?? {};
  const cab = (chave: keyof Cabecalho) => ({
    value: formulario.cabecalho[chave],
    onInput: (e: Event) => mudar({ ...formulario, cabecalho: { ...formulario.cabecalho, [chave]: valorDe(e) } }),
  });
  const preco = (chave: keyof Formulario['preco']) => ({
    value: formulario.preco[chave],
    onInput: (e: Event) => mudar({ ...formulario, preco: { ...formulario.preco, [chave]: valorDe(e) } }),
  });
  const mudarCampo = (chave: string, v: string) => {
    const campos = { ...formulario.campos, [chave]: v };
    // O total de banheiros acompanha os outros campos enquanto o atendente não digitar outro valor.
    if (modelo.conteudo.campos.some((c) => c.chave === 'total_banheiros') && chave !== 'total_banheiros') {
      const antes = totalBanheiros(formulario.campos);
      if (!formulario.campos.total_banheiros || formulario.campos.total_banheiros === antes) campos.total_banheiros = totalBanheiros(campos) ?? campos.total_banheiros;
    }
    mudar({ ...formulario, campos });
  };
  const centavos = centavosDe(formulario.preco.valor);
  // Só as linhas de cabeçalho que este modelo usa (como no Word dele).
  const linhas = modelo.conteudo.cabecalho;
  const usa = (...l: string[]) => !linhas || l.some((x) => (linhas as string[]).includes(x));
  const rotuloValor = modelo.conteudo.caixa.rotuloValor.replace(/[:\s]+$/, '');

  return (
    <div class="co-form">
      {ctx.oportunidades.length > 1 && (
        <Campo rotulo="Oportunidade deste atendimento" ajuda="O valor do orçamento é gravado nesta oportunidade.">
          <select value={String(ctx.oportunidadeId ?? '')} onChange={(e) => trocarOportunidade(Number((e.target as HTMLSelectElement).value))}>
            {ctx.oportunidades.map((o) => (
              <option key={o.id} value={o.id}>
                {o.titulo} (#{o.id})
              </option>
            ))}
          </select>
        </Campo>
      )}

      <h3 class="co-secao">Cliente</h3>
      <div class="co-grade">
        <Campo rotulo="Nome completo ou razão social" obrigatorio>
          <input type="text" {...cab('cliente')} />
        </Campo>
        <Campo rotulo={rot.documento ?? 'CPF ou CNPJ'} obrigatorio>
          <input type="text" inputMode="numeric" {...cab('documento')} />
        </Campo>
        <Campo rotulo={rot.endereco ?? 'Endereço da detecção e CEP'} obrigatorio largo>
          <input type="text" {...cab('endereco')} />
        </Campo>
        <Campo rotulo="Contato (nome e telefone)" obrigatorio>
          <input type="text" {...cab('contato')} />
        </Campo>
        {usa('telefone', 'telefoneEmail') && (
          <Campo rotulo="Telefone">
            <input type="text" inputMode="tel" {...cab('telefone')} />
          </Campo>
        )}
        {usa('email', 'telefoneEmail') && (
          <Campo rotulo="E-mail para NF e boleto">
            <input type="email" {...cab('email')} />
          </Campo>
        )}
        {usa('acompanhamento') && (
          <Campo rotulo="Acompanhamento" ajuda="Quem acompanha os testes no local.">
            <input type="text" {...cab('acompanhamento')} />
          </Campo>
        )}
      </div>

      {modelo.conteudo.campos.length > 0 && (
        <>
          <h3 class="co-secao">Dados do serviço</h3>
          <div class="co-grade">
            {modelo.conteudo.campos.map((c) => (
              <CampoProprio key={c.chave} campo={c} valor={formulario.campos[c.chave] ?? ''} mudar={(v) => mudarCampo(c.chave, v)} />
            ))}
          </div>
        </>
      )}

      <h3 class="co-secao">Valor e condições</h3>
      <div class="co-grade">
        <Campo rotulo={`${rotuloValor} (R$)`} obrigatorio ajuda={centavos ? dinheiro(centavos / 100) : 'Sempre digitado pelo atendente.'}>
          <input type="text" inputMode="decimal" placeholder="0,00" {...preco('valor')} />
        </Campo>
        <Campo rotulo="Validade da proposta (dias)" ajuda="Em branco: não aparece no orçamento.">
          <input type="text" inputMode="numeric" {...preco('validadeDias')} />
        </Campo>
        <Campo rotulo="Forma e data de pagamento" obrigatorio largo>
          <textarea rows={2} {...preco('pagamento')} />
        </Campo>
        <Campo rotulo="Horário de execução" largo>
          <input type="text" {...preco('horario')} />
        </Campo>
      </div>
    </div>
  );
}

// ── 3. Prévia ──────────────────────────────────────────────────────────────────
function Blocos({ blocos }: { blocos: Bloco[] }) {
  return (
    <>
      {blocos.map((b, i) =>
        b.tipo === 'subtitulo' ? (
          <h4 key={i}>{b.texto}</h4>
        ) : b.tipo === 'paragrafo' ? (
          <p key={i}>{b.texto}</p>
        ) : (
          <p key={i} class={b.tipo === 'subitem' ? 'co-subitem' : 'co-item'}>
            {b.texto}
          </p>
        ),
      )}
    </>
  );
}

/** A folha como vai sair no PDF (mesma estrutura que o serviço desenha). */
export function Previa({ doc }: { doc: Documento }) {
  return (
    <article class="co-folha" aria-label="Prévia do orçamento">
      <p class="co-folha-local">{doc.local}</p>
      <dl class="co-folha-cabecalho">
        {doc.cabecalho.map((l) => (
          <div key={l.rotulo}>
            <dt>{l.rotulo}:</dt> <dd>{l.valor}</dd>
          </div>
        ))}
      </dl>
      {doc.institucional && (
        <details class="co-folha-inst">
          <summary>{doc.institucional.titulo}</summary>
          {doc.institucional.paragrafos.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p>
            <strong>{doc.institucional.chamada}</strong>
          </p>
        </details>
      )}
      {doc.introducao.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <h3 class="co-folha-titulo">{doc.titulo}</h3>
      <Blocos blocos={doc.escopo} />
      <div class="co-folha-caixa">
        {doc.caixa.map((l, i) => (l.destaque ? <strong key={i}>{l.texto}</strong> : <span key={i}>{l.texto}</span>))}
      </div>
      <Blocos blocos={doc.observacoes} />
      <details class="co-folha-termos">
        <summary>
          {doc.tituloTermos} ({doc.termos.length} itens)
        </summary>
        <Blocos blocos={doc.termos} />
      </details>
      <p>{doc.encerramento}</p>
      <p class="co-folha-assinatura">
        Atenciosamente,
        <br />
        <strong>{doc.assinatura.nome}</strong>
        {doc.assinatura.linhas.map((l) => (
          <span key={l}>
            <br />
            {l}
          </span>
        ))}
      </p>
    </article>
  );
}


// ── 4. Orçamentos deste atendimento (ficam salvos) ─────────────────────────────
export type EstadoCrm = 'gravando' | 'ok' | 'falhou' | 'sem-oportunidade';

const quando = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Link que baixa o PDF (o mesmo link do cliente, com ?baixar=1). */
const linkBaixar = (url: string) => `${url}${url.includes('?') ? '&' : '?'}baixar=1`;

export function OrcamentosDoAtendimento({
  itens,
  enviando,
  enviar,
  crm,
  tentarCrm,
  recarregar,
}: {
  recarregar: () => void;
  itens: ItemAtendimento[];
  enviando: string | null;
  enviar: (item: ItemAtendimento) => void;
  /** Situação do CRM do orçamento que acabou de ser gerado. */
  crm: { numero: string; estado: EstadoCrm } | null;
  tentarCrm: (item: ItemAtendimento) => void;
}) {
  return (
    <section class="co-salvos" aria-label="Orçamentos deste atendimento">
      <div class="co-salvos-topo">
        <h3 class="co-secao">Orçamentos deste atendimento</h3>
        <button type="button" class="kt-botao kt-botao-fantasma kt-botao-pequeno" title="Recarregar" aria-label="Recarregar" onClick={recarregar}>
          <Icone nome="atualizar" tamanho={13} />
        </button>
      </div>
      {itens.length === 0 ? (
        <p class="kt-muted co-vazio">Nenhum orçamento gerado ainda. Escolha o modelo abaixo.</p>
      ) : (
        <ul class="co-lista">
          {itens.map((o) => {
            const estadoCrm = crm?.numero === o.numero ? crm.estado : null;
            return (
              <li key={o.numero} class={`co-item-salvo${estadoCrm ? ' co-novo' : ''}`}>
                <div class="co-item-topo">
                  <strong>{o.numero}</strong>
                  <span class="co-sigla">{o.sigla}</span>
                  <span class="co-valor">{dinheiro(o.valorCentavos / 100)}</span>
                </div>
                <p class="kt-muted co-item-info">
                  {o.modelo} · {quando.format(new Date(o.criadoEm))} · {o.atendente}
                </p>
                {o.enviadoEm && (
                  <p class="co-ok co-item-info">
                    <Icone nome="check" tamanho={13} /> Enviado no chat em {quando.format(new Date(o.enviadoEm))}
                  </p>
                )}
                {estadoCrm === 'gravando' && <p class="kt-muted co-item-info">Gravando o valor na oportunidade…</p>}
                {estadoCrm === 'ok' && (
                  <p class="co-ok co-item-info">
                    <Icone nome="check" tamanho={13} /> Valor gravado na oportunidade.
                  </p>
                )}
                {estadoCrm === 'sem-oportunidade' && <p class="kt-muted co-item-info">Sem oportunidade neste atendimento: o valor não foi para o CRM.</p>}
                {estadoCrm === 'falhou' && (
                  <p class="co-erro co-item-info">
                    O valor não foi gravado na oportunidade.{' '}
                    <button type="button" class="kt-link" onClick={() => tentarCrm(o)}>
                      Tentar de novo
                    </button>
                  </p>
                )}
                <div class="co-item-acoes">
                  <a class="kt-botao kt-botao-secundario kt-botao-pequeno" href={linkBaixar(o.pdfUrl)} target="_blank" rel="noopener noreferrer" download={o.nomeArquivo}>
                    <Icone nome="baixar" tamanho={14} />
                    Baixar
                  </a>
                  <a class="kt-botao kt-botao-fantasma kt-botao-pequeno" href={o.pdfUrl} target="_blank" rel="noopener noreferrer">
                    <Icone nome="externo" tamanho={14} />
                    Abrir
                  </a>
                  <button type="button" class="kt-botao kt-botao-pequeno" disabled={enviando === o.numero} onClick={() => enviar(o)}>
                    <Icone nome="enviar" tamanho={14} />
                    {enviando === o.numero ? 'Enviando…' : o.enviadoEm ? 'Enviar de novo' : 'Enviar no chat'}
                  </button>
                  <BotaoCopiar texto={o.pdfUrl} rotulo="Copiar link" aoCopiar="Link do PDF copiado." />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
