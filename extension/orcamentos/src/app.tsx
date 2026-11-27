import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Api, criarApi, mensagemDeErro } from '../../comum/api';
import { Aviso, Carregando } from '../../comum/componentes';
import { copiar } from '../../comum/copiar';
import { Icone } from '../../comum/icones';
import { avisar, CtxOmni, Omni } from '../../comum/omni';
import { apagarRascunho, CAMPO, carregarContexto, formularioNovo, gravarRascunho, lerRascunho, pedidoDe } from './contexto';
import { EstadoCrm, OrcamentosDoAtendimento, Preencher, Previa, SeletorModelo } from './telas';
import type { Contexto, Documento, Formulario, Gerado, ItemAtendimento, Modelo } from './tipos';

/**
 * Painel lateral do atendimento (chatPanel). No topo, os orçamentos já gerados nesta conversa (ficam salvos:
 * baixar, abrir e enviar no chat). Embaixo, o seletor de modelo e o formulário do orçamento novo.
 * O painel continua montado quando o atendente troca de conversa: o evento omniChatSelected recarrega tudo.
 */
export function App({ omni, ctx }: { omni: Omni; ctx: CtxOmni }) {
  const api = useMemo<Api | null>(() => criarApi(omni, ctx), [omni, ctx]);
  const [modelos, setModelos] = useState<Modelo[] | null>(null);
  const [contexto, setContexto] = useState<Contexto | null>(null);
  const [salvos, setSalvos] = useState<ItemAtendimento[]>([]);
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [previa, setPrevia] = useState<{ documento: Documento; erros: string[] } | null>(null);
  const [crm, setCrm] = useState<{ numero: string; estado: EstadoCrm } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [recarga, setRecarga] = useState(0);
  const temRascunho = useRef(false);

  // Troca de conversa com o painel aberto: recarrega o atendimento.
  useEffect(() => {
    const cancelar = omni.on('omniChatSelected', () => setRecarga((v) => v + 1));
    return () => {
      if (typeof cancelar === 'function') cancelar();
    };
  }, [omni]);

  const buscarSalvos = async (c: Contexto) => {
    if (!api) return;
    const q = new URLSearchParams();
    if (c.chatId != null) q.set('chat', String(c.chatId));
    if (c.oportunidades.length) q.set('oportunidades', c.oportunidades.map((o) => o.id).join(','));
    if (!q.toString()) return setSalvos([]);
    const r = await api<{ itens: ItemAtendimento[] }>(`/orcamentos/do-atendimento?${q}`);
    setSalvos(r.itens);
  };

  // Carga: modelos (uma vez), atendimento, orçamentos salvos e o rascunho desta conversa.
  useEffect(() => {
    if (!api) return;
    let vale = true;
    setContexto(null);
    setFormulario(null);
    setPrevia(null);
    setCrm(null);
    setErro(null);
    temRascunho.current = false;
    (async () => {
      try {
        const [m, c] = await Promise.all([modelos ? Promise.resolve({ modelos }) : api<{ modelos: Modelo[] }>('/modelos'), carregarContexto(omni)]);
        if (!vale) return;
        setModelos(m.modelos);
        setContexto(c);
        await buscarSalvos(c).catch(() => setSalvos([]));
        const r = await lerRascunho(omni, c.chatId);
        if (vale && r && m.modelos.some((x) => x.id === r.modeloId)) {
          temRascunho.current = true;
          setFormulario(r);
        }
      } catch (e) {
        if (vale) setErro(mensagemDeErro(e));
      }
    })();
    return () => {
      vale = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, omni, recarga]);

  const modelo = modelos?.find((m) => m.id === formulario?.modeloId) ?? null;

  const mudar = (f: Formulario) => {
    setFormulario(f);
    gravarRascunho(omni, contexto?.chatId ?? null, f);
  };

  const escolher = (m: Modelo) => {
    if (!contexto) return;
    // Trocar de modelo mantém o cabeçalho e o valor já digitados.
    const novo = formularioNovo(m, contexto.preenchido);
    mudar(formulario ? { ...novo, cabecalho: formulario.cabecalho, preco: { ...novo.preco, valor: formulario.preco.valor } } : novo);
    setPrevia(null);
  };

  const trocarOportunidade = async (id: number) => {
    try {
      const c = await carregarContexto(omni, id);
      setContexto(c);
      if (formulario) mudar({ ...formulario, cabecalho: { ...formulario.cabecalho, ...Object.fromEntries(Object.entries(c.preenchido).filter(([, v]) => v)) } });
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  const verPrevia = async () => {
    if (!api || !formulario || !contexto) return;
    setOcupado(true);
    setErro(null);
    try {
      setPrevia(await api<{ documento: Documento; erros: string[] }>('/orcamentos/previa', { method: 'POST', body: pedidoDe(formulario, contexto) }));
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setOcupado(false);
    }
  };

  const gravarCrm = async (numero: string, oportunidadeId: number | null, valorCentavos: number) => {
    if (!api) return;
    if (!oportunidadeId) return setCrm({ numero, estado: 'sem-oportunidade' });
    setCrm({ numero, estado: 'gravando' });
    let ok = false;
    try {
      // Pela sessão do atendente: valor (em reais) e o campo do formulário "Foi colocado o valor do trabalho no CRM?".
      await omni.crm.update(oportunidadeId, { value: valorCentavos / 100, formsdata: { [CAMPO.valorNoCrm]: 'Sim' } }, { silent: true });
      ok = true;
    } catch {
      ok = false;
    }
    setCrm({ numero, estado: ok ? 'ok' : 'falhou' });
    api(`/orcamentos/${numero}/crm`, { method: 'POST', body: { gravado: ok } }).catch(() => {});
  };

  const gerar = async () => {
    if (!api || !formulario || !contexto) return;
    const r = await omni.ui
      .confirm({ title: 'Gerar orçamento', message: 'Confirma? O número do orçamento é reservado agora e o valor vai para a oportunidade.', okLabel: 'Gerar', cancelLabel: 'Voltar' })
      .catch(() => ({ confirmed: true }));
    if (!r.confirmed) return;
    setOcupado(true);
    setErro(null);
    try {
      const g = await api<Gerado>('/orcamentos', { method: 'POST', body: pedidoDe(formulario, contexto) });
      apagarRascunho(omni, contexto.chatId);
      setFormulario(null);
      setPrevia(null);
      temRascunho.current = false;
      avisar(`Orçamento ${g.numero} gerado e salvo neste atendimento.`);
      await buscarSalvos(contexto).catch(() => {});
      await gravarCrm(g.numero, g.oportunidadeId, g.valorCentavos);
    } catch (e) {
      setErro(mensagemDeErro(e));
      const lista = (e as { erros?: string[] }).erros;
      if (lista?.length && previa) setPrevia({ ...previa, erros: lista });
    } finally {
      setOcupado(false);
    }
  };

  /**
   * O iframe da extensão é isolado, e o Chrome bloqueia o visualizador de PDF em tudo o que ele abre. O PDF
   * abre num diálogo da Kentro (omni.ui.openEmbed) na página /ver do serviço (PDF.js), com Baixar e Imprimir.
   * Se a Kentro recusar, o link vai para a área de transferência para colar numa guia nova.
   */
  const verPdf = async (o: ItemAtendimento) => {
    try {
      const r = await omni.ui.openEmbed?.({ url: o.verUrl, size: 'xl', title: `Orçamento ${o.numero} — ${o.cliente}` });
      if (r?.opened) return;
    } catch {
      // segue para o link copiado
    }
    const ok = await copiar(o.pdfUrl);
    avisar(ok ? 'Não deu para abrir aqui: o link do PDF foi copiado. Cole numa guia nova do navegador.' : 'Não deu para abrir aqui. Use "Copiar link".', 'info');
  };

  const enviar = async (o: ItemAtendimento) => {
    if (!api || !contexto?.chatId) return setErro('Abra uma conversa para enviar o orçamento.');
    const r = await omni.ui
      .confirm({ title: 'Enviar ao cliente', message: `Enviar o PDF do orçamento ${o.numero} e a mensagem padrão nesta conversa?`, okLabel: 'Enviar', cancelLabel: 'Cancelar' })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setEnviando(o.numero);
    setErro(null);
    try {
      await omni.chats.sendMessage(contexto.chatId, { fileUrl: o.pdfUrl, fileName: o.nomeArquivo });
      await omni.chats.sendMessage(contexto.chatId, { text: o.mensagem });
      avisar('PDF e mensagem enviados.');
      await api(`/orcamentos/${o.numero}/enviado`, { method: 'POST', body: {} }).catch(() => {});
      await buscarSalvos(contexto).catch(() => {});
    } catch {
      setErro('Não foi possível enviar na conversa. Use "Copiar link" e envie pelo chat.');
    } finally {
      setEnviando(null);
    }
  };

  if (!api) {
    return (
      <main class="co">
        <Aviso tipo="erro">A extensão não recebeu os dados da instalação. Recarregue a página; se continuar, avise o suporte da Kentro.</Aviso>
      </main>
    );
  }

  return (
    <main class="co">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!modelos || !contexto ? (
        !erro && <Carregando texto="Carregando o atendimento…" />
      ) : (
        <>
          {contexto.chatId == null && <Aviso tipo="info">Abra uma conversa para fazer o orçamento com os dados do cliente.</Aviso>}

          {!previa && (
            <OrcamentosDoAtendimento
              itens={salvos}
              enviando={enviando}
              enviar={enviar}
              crm={crm}
              tentarCrm={(o) => gravarCrm(o.numero, o.oportunidadeId, o.valorCentavos)}
              recarregar={() => setRecarga((v) => v + 1)}
              verPdf={verPdf}
            />
          )}

          {previa && formulario && modelo ? (
            <>
              <h3 class="co-secao">
                Prévia · {modelo.sigla} — {modelo.nome}
              </h3>
              {previa.erros.length > 0 && (
                <Aviso tipo="erro">
                  <strong>Corrija antes de gerar:</strong>
                  <ul class="co-erros">
                    {previa.erros.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </Aviso>
              )}
              <Previa doc={previa.documento} />
              <footer class="co-rodape">
                <button type="button" class="kt-botao kt-botao-fantasma" onClick={() => setPrevia(null)}>
                  Voltar e editar
                </button>
                <button type="button" class="kt-botao kt-botao-sucesso" disabled={ocupado || previa.erros.length > 0} onClick={gerar}>
                  {ocupado ? 'Gerando…' : 'Gerar orçamento'}
                </button>
              </footer>
            </>
          ) : (
            <section class="co-novo-orcamento">
              <h3 class="co-secao">Novo orçamento</h3>
              <SeletorModelo modelos={modelos} atual={formulario?.modeloId ?? null} escolher={escolher} />
              {temRascunho.current && formulario && <Aviso tipo="info">Rascunho recuperado desta conversa.</Aviso>}
              {modelo && formulario && (
                <>
                  <Preencher modelo={modelo} formulario={formulario} mudar={mudar} ctx={contexto} trocarOportunidade={trocarOportunidade} />
                  <footer class="co-rodape">
                    <button
                      type="button"
                      class="kt-botao kt-botao-fantasma"
                      onClick={() => {
                        setFormulario(null);
                        apagarRascunho(omni, contexto.chatId);
                        temRascunho.current = false;
                      }}
                    >
                      Descartar
                    </button>
                    <button type="button" class="kt-botao" disabled={ocupado} onClick={verPrevia}>
                      {ocupado ? 'Montando…' : 'Ver prévia'}
                      <Icone nome="direita" tamanho={15} />
                    </button>
                  </footer>
                </>
              )}
            </section>
          )}
        </>
      )}
      <p class="co-marca">Canumã · by Kentro</p>
    </main>
  );
}
