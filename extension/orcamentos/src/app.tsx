import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Api, criarApi, mensagemDeErro } from '../../comum/api';
import { Aviso, Carregando } from '../../comum/componentes';
import { Icone } from '../../comum/icones';
import { avisar, CtxOmni, Omni } from '../../comum/omni';
import { apagarRascunho, CAMPO, carregarContexto, formularioNovo, gravarRascunho, lerRascunho, pedidoDe } from './contexto';
import { EscolherModelo, EstadoCrm, Preencher, Previa, Resultado } from './telas';
import type { Contexto, Documento, Formulario, Gerado, Modelo } from './tipos';

type Passo = 'modelo' | 'preencher' | 'previa' | 'resultado';

const PASSOS: { id: Passo; rotulo: string }[] = [
  { id: 'modelo', rotulo: 'Modelo' },
  { id: 'preencher', rotulo: 'Dados' },
  { id: 'previa', rotulo: 'Prévia' },
  { id: 'resultado', rotulo: 'Pronto' },
];

export function App({ omni, ctx }: { omni: Omni; ctx: CtxOmni }) {
  const api = useMemo<Api | null>(() => criarApi(omni, ctx), [omni, ctx]);
  const [modelos, setModelos] = useState<Modelo[] | null>(null);
  const [contexto, setContexto] = useState<Contexto | null>(null);
  const [passo, setPasso] = useState<Passo>('modelo');
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [previa, setPrevia] = useState<{ documento: Documento; erros: string[] } | null>(null);
  const [gerado, setGerado] = useState<Gerado | null>(null);
  const [crm, setCrm] = useState<EstadoCrm>('gravando');
  const [ocupado, setOcupado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const temRascunho = useRef(false);

  // Carga: modelos (serviço) e atendimento (Kentro) em paralelo; depois, o rascunho deste atendimento.
  useEffect(() => {
    if (!api) return;
    let vale = true;
    (async () => {
      try {
        const [m, c] = await Promise.all([api<{ modelos: Modelo[] }>('/modelos'), carregarContexto(omni)]);
        if (!vale) return;
        setModelos(m.modelos);
        setContexto(c);
        const r = await lerRascunho(omni, c.chatId);
        if (vale && r && m.modelos.some((x) => x.id === r.modeloId)) {
          temRascunho.current = true;
          setFormulario(r);
          setPasso('preencher');
        }
      } catch (e) {
        if (vale) setErro(mensagemDeErro(e));
      }
    })();
    return () => {
      vale = false;
    };
  }, [api, omni]);

  const modelo = modelos?.find((m) => m.id === formulario?.modeloId) ?? null;

  const mudar = (f: Formulario) => {
    setFormulario(f);
    gravarRascunho(omni, contexto?.chatId ?? null, f);
  };

  const escolher = (m: Modelo) => {
    if (!contexto) return;
    // Trocar de modelo mantém o cabeçalho e o preço já digitados.
    const novo = formularioNovo(m, contexto.preenchido);
    const f = formulario ? { ...novo, cabecalho: formulario.cabecalho, preco: { ...novo.preco, valor: formulario.preco.valor } } : novo;
    mudar(f);
    setPasso('preencher');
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
      setPasso('previa');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setOcupado(false);
    }
  };

  const gravarCrm = async (g: Gerado) => {
    if (!api) return;
    if (!g.oportunidadeId) return setCrm('sem-oportunidade');
    setCrm('gravando');
    let ok = false;
    try {
      // Pela sessão do atendente: valor (em reais) e o campo do formulário "Orçamento".
      await omni.crm.update(g.oportunidadeId, { value: g.valorCentavos / 100, formsdata: { [CAMPO.valorNoCrm]: 'Sim' } }, { silent: true });
      ok = true;
    } catch {
      ok = false;
    }
    setCrm(ok ? 'ok' : 'falhou');
    api(`/orcamentos/${g.numero}/crm`, { method: 'POST', body: { gravado: ok } }).catch(() => {});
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
      setGerado(g);
      setEnviado(false);
      setPasso('resultado');
      apagarRascunho(omni, contexto.chatId);
      avisar(`Orçamento ${g.numero} gerado.`);
      await gravarCrm(g);
    } catch (e) {
      setErro(mensagemDeErro(e));
      const lista = (e as { erros?: string[] }).erros;
      if (lista?.length && previa) setPrevia({ ...previa, erros: lista });
    } finally {
      setOcupado(false);
    }
  };

  const enviar = async () => {
    if (!api || !gerado || !contexto?.chatId) return;
    const r = await omni.ui
      .confirm({ title: 'Enviar ao cliente', message: `Enviar o PDF do orçamento ${gerado.numero} e a mensagem padrão neste chat?`, okLabel: 'Enviar', cancelLabel: 'Cancelar' })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setEnviando(true);
    try {
      await omni.chats.sendMessage(contexto.chatId, { fileUrl: gerado.pdfUrl, fileName: gerado.nomeArquivo });
      await omni.chats.sendMessage(contexto.chatId, { text: gerado.mensagem });
      setEnviado(true);
      avisar('PDF e mensagem enviados.');
      api(`/orcamentos/${gerado.numero}/enviado`, { method: 'POST', body: {} }).catch(() => {});
    } catch {
      setErro('Não foi possível enviar no chat. Copie o link e a mensagem e envie pelo chat.');
    } finally {
      setEnviando(false);
    }
  };

  const recomecar = () => {
    setFormulario(null);
    setPrevia(null);
    setGerado(null);
    setErro(null);
    setPasso('modelo');
  };

  if (!api) {
    return (
      <main class="co">
        <Aviso tipo="erro">A extensão não recebeu os dados da instalação. Feche e abra de novo; se continuar, avise o suporte da Kentro.</Aviso>
      </main>
    );
  }

  const indice = PASSOS.findIndex((p) => p.id === passo);
  return (
    <main class="co">
      <header class="co-topo">
        <div>
          <h1>Gerar orçamento</h1>
          {modelo && passo !== 'modelo' && (
            <p class="kt-muted">
              {modelo.sigla} · {modelo.nome}
            </p>
          )}
        </div>
        <ol class="co-passos" aria-label="Etapas">
          {PASSOS.map((p, i) => (
            <li key={p.id} class={i < indice ? 'co-feito' : i === indice ? 'co-atual' : ''} aria-current={i === indice ? 'step' : undefined}>
              <span>{i < indice ? <Icone nome="check" tamanho={12} /> : i + 1}</span>
              {p.rotulo}
            </li>
          ))}
        </ol>
      </header>

      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!modelos || !contexto ? (
        !erro && <Carregando texto="Preparando o orçamento…" />
      ) : (
        <>
          {contexto.chatId == null && passo !== 'resultado' && <Aviso tipo="info">Abra o orçamento a partir de um atendimento para os dados do cliente virem preenchidos.</Aviso>}
          {temRascunho.current && passo === 'preencher' && <Aviso tipo="info">Rascunho recuperado deste atendimento.</Aviso>}

          {passo === 'modelo' && <EscolherModelo modelos={modelos} escolher={escolher} />}

          {passo === 'preencher' && modelo && formulario && (
            <>
              <Preencher modelo={modelo} formulario={formulario} mudar={mudar} ctx={contexto} trocarOportunidade={trocarOportunidade} />
              <footer class="co-rodape">
                <button type="button" class="kt-botao kt-botao-fantasma" onClick={() => setPasso('modelo')}>
                  Trocar modelo
                </button>
                <button type="button" class="kt-botao" disabled={ocupado} onClick={verPrevia}>
                  {ocupado ? 'Montando…' : 'Ver prévia'}
                  <Icone nome="direita" tamanho={15} />
                </button>
              </footer>
            </>
          )}

          {passo === 'previa' && previa && (
            <>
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
                <button type="button" class="kt-botao kt-botao-fantasma" onClick={() => setPasso('preencher')}>
                  Voltar e editar
                </button>
                <button type="button" class="kt-botao kt-botao-sucesso" disabled={ocupado || previa.erros.length > 0} onClick={gerar}>
                  {ocupado ? 'Gerando…' : 'Gerar orçamento'}
                </button>
              </footer>
            </>
          )}

          {passo === 'resultado' && gerado && (
            <Resultado gerado={gerado} crm={crm} enviando={enviando} enviado={enviado} enviar={enviar} tentarCrm={() => gravarCrm(gerado)} novo={recomecar} />
          )}
        </>
      )}
      <p class="co-marca">Canumã · by Kentro</p>
    </main>
  );
}
