import { ComponentChildren } from 'preact';
import { BotaoCopiar } from '../../comum/componentes';
import { dinheiro } from '../../comum/formato';
import { Icone } from '../../comum/icones';
import { centavosDe } from './contexto';
import type { Bloco, Cabecalho, CampoModelo, Contexto, Documento, Formulario, Gerado, Modelo } from './tipos';

// ── 1. Escolher o modelo ───────────────────────────────────────────────────────
export function EscolherModelo({ modelos, escolher }: { modelos: Modelo[]; escolher: (m: Modelo) => void }) {
  return (
    <div class="co-modelos">
      {modelos.map((m) => (
        <button key={m.id} type="button" class="co-modelo" onClick={() => escolher(m)}>
          <span class="co-sigla">{m.sigla}</span>
          <strong>{m.nome}</strong>
          <span class="kt-muted co-modelo-titulo">{m.conteudo.titulo.replace(/^PROPOSTA DE TESTES\s*[:–-]\s*/i, '')}</span>
        </button>
      ))}
    </div>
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

// ── 4. Resultado ───────────────────────────────────────────────────────────────
export type EstadoCrm = 'gravando' | 'ok' | 'falhou' | 'sem-oportunidade';

export function Resultado({
  gerado,
  crm,
  enviando,
  enviado,
  enviar,
  tentarCrm,
  novo,
}: {
  gerado: Gerado;
  crm: EstadoCrm;
  enviando: boolean;
  enviado: boolean;
  enviar: () => void;
  tentarCrm: () => void;
  novo: () => void;
}) {
  return (
    <div class="co-resultado">
      <div class="co-numero">
        <Icone nome="check" tamanho={22} />
        <div>
          <span class="kt-muted">Orçamento gerado</span>
          <strong>{gerado.numero}</strong>
          <span>
            {gerado.cliente} · {dinheiro(gerado.valorCentavos / 100)}
          </span>
        </div>
      </div>

      <section class="co-bloco">
        <h3 class="co-secao">PDF</h3>
        <div class="kt-linha-acoes">
          <a class="kt-botao kt-botao-secundario" href={gerado.pdfUrl} target="_blank" rel="noopener noreferrer">
            <Icone nome="externo" tamanho={15} />
            Abrir o PDF
          </a>
          <BotaoCopiar texto={gerado.pdfUrl} rotulo="Copiar link" aoCopiar="Link do PDF copiado." />
        </div>
      </section>

      <section class="co-bloco">
        <h3 class="co-secao">Mensagem para o cliente</h3>
        <p class="co-mensagem">{gerado.mensagem}</p>
        <div class="kt-linha-acoes">
          <BotaoCopiar texto={gerado.mensagem} rotulo="Copiar mensagem" aoCopiar="Mensagem copiada." />
          <button type="button" class="kt-botao" disabled={enviando || enviado} onClick={enviar}>
            <Icone nome={enviado ? 'check' : 'enviar'} tamanho={15} />
            {enviado ? 'Enviado no chat' : enviando ? 'Enviando…' : 'Enviar PDF e mensagem no chat'}
          </button>
        </div>
      </section>

      <section class="co-bloco">
        <h3 class="co-secao">CRM</h3>
        {crm === 'gravando' && <p class="kt-muted">Gravando o valor na oportunidade…</p>}
        {crm === 'ok' && (
          <p class="co-ok">
            <Icone nome="check" tamanho={15} /> Valor gravado na oportunidade e "Foi colocado o valor do trabalho no CRM?" marcado como Sim.
          </p>
        )}
        {crm === 'sem-oportunidade' && <p class="kt-muted">Este atendimento não tem oportunidade: o valor não foi gravado no CRM.</p>}
        {crm === 'falhou' && (
          <p class="co-erro">
            Não foi possível gravar o valor na oportunidade.{' '}
            <button type="button" class="kt-link" onClick={tentarCrm}>
              Tentar de novo
            </button>
          </p>
        )}
      </section>

      <button type="button" class="kt-botao kt-botao-fantasma" onClick={novo}>
        <Icone nome="mais" tamanho={15} />
        Novo orçamento
      </button>
    </div>
  );
}
