import { useEffect, useState } from 'preact/hooks';
import { Api, mensagemDeErro } from '../../comum/api';
import { Aviso, Carregando, Vazio } from '../../comum/componentes';
import { dinheiro } from '../../comum/formato';
import { Icone } from '../../comum/icones';
import { copiar } from '../../comum/copiar';
import { avisar, Omni } from '../../comum/omni';

interface ItemOrcamento {
  numero: string;
  cliente: string;
  modelo: string;
  sigla: string;
  modeloVersao: number;
  valorCentavos: number;
  atendente: string;
  criadoEm: string;
  pdfUrl: string;
  /** Página com o PDF (PDF.js): o visualizador do Chrome é bloqueado dentro da Kentro. */
  verUrl: string;
  gravadoNoCrm: boolean;
  enviadoEm: string | null;
  oportunidadeId: number | null;
}

interface Lista {
  total: number;
  pagina: number;
  porPagina: number;
  itens: ItemOrcamento[];
}

const dataHora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

function Numeracao({ api, omni }: { api: Api; omni: Omni }) {
  const [n, setN] = useState<{ anoMes: string; proximo: string; ultimo: number } | null>(null);
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    api<{ anoMes: string; proximo: string; ultimo: number }>('/orcamentos/numeracao').then(setN, (e) => setErro(mensagemDeErro(e)));
  }, [api]);

  const ajustar = async () => {
    const proximo = Number(valor);
    if (!Number.isInteger(proximo) || proximo < 1) return setErro('Digite só o número sequencial (ex.: 50 para o próximo sair 26-11-050).');
    const r = await omni.ui
      .confirm({ title: 'Numeração', message: `O próximo orçamento do mês sai com o número ${proximo}. A numeração só avança, nunca volta.`, okLabel: 'Ajustar' })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    try {
      setN(await api('/orcamentos/numeracao', { method: 'PUT', body: { proximo } }));
      setValor('');
      setErro(null);
      avisar('Numeração ajustada.');
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  return (
    <section class="kt-card">
      <header class="kt-card-topo">
        <span class="kt-card-icone">
          <Icone nome="lista" tamanho={18} />
        </span>
        <div class="kt-card-titulos">
          <h2>Numeração AA-MM-NNN</h2>
          <p class="kt-muted">
            {n ? (
              <>
                Próximo número deste mês: <strong>{n.proximo}</strong>. Se a equipe ainda numera orçamentos à mão, avance para depois do último usado.
              </>
            ) : (
              'Carregando…'
            )}
          </p>
        </div>
        <div class="kt-card-acoes cg-numeracao">
          <input class="kt-entrada-tabela" type="text" inputMode="numeric" placeholder="Próximo nº" value={valor} onInput={(e) => setValor((e.target as HTMLInputElement).value)} />
          <button type="button" class="kt-botao kt-botao-secundario" disabled={!valor.trim()} onClick={ajustar}>
            Avançar
          </button>
        </div>
      </header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
    </section>
  );
}

export function AbaOrcamentos({ api, omni }: { api: Api; omni: Omni }) {
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<Lista | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setTermo(busca.trim());
      setPagina(1);
    }, 350);
    return () => clearTimeout(t);
  }, [busca]);

  const [recarga, setRecarga] = useState(0);
  const [excluindo, setExcluindo] = useState<string | null>(null);

  useEffect(() => {
    setErro(null);
    api<Lista>(`/orcamentos?pagina=${pagina}${termo ? `&busca=${encodeURIComponent(termo)}` : ''}`).then(setLista, (e) => setErro(mensagemDeErro(e)));
  }, [api, termo, pagina, recarga]);

  const excluir = async (o: ItemOrcamento) => {
    const r = await omni.ui
      .confirm({
        title: `Excluir o orçamento ${o.numero}`,
        message:
          `O orçamento ${o.numero} (${o.cliente}, ${dinheiro(o.valorCentavos / 100)}) e o PDF dele serão apagados e não podem ser recuperados. ` +
          'O link do PDF que foi enviado ao cliente para de abrir. O número não é reaproveitado, e o valor gravado na oportunidade do CRM continua como está.',
        okLabel: 'Excluir',
        cancelLabel: 'Cancelar',
      })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setExcluindo(o.numero);
    try {
      await api(`/orcamentos/${encodeURIComponent(o.numero)}`, { method: 'DELETE' });
      avisar(`Orçamento ${o.numero} excluído.`);
      setRecarga((v) => v + 1);
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setExcluindo(null);
    }
  };

  /** Abre o PDF num diálogo da Kentro (página /ver do serviço); se recusar, copia o link. */
  const verPdf = async (o: ItemOrcamento) => {
    try {
      const r = await omni.ui.openEmbed?.({ url: o.verUrl, size: 'xl', title: `Orçamento ${o.numero} — ${o.cliente}` });
      if (r?.opened) return;
    } catch {
      // segue para o link copiado
    }
    const ok = await copiar(o.pdfUrl);
    avisar(ok ? 'Não deu para abrir aqui: o link do PDF foi copiado. Cole numa guia nova do navegador.' : 'Não deu para abrir o PDF aqui.', 'info');
  };

  const paginas = lista ? Math.max(1, Math.ceil(lista.total / lista.porPagina)) : 1;
  return (
    <>
      <Numeracao api={api} omni={omni} />
      <div class="kt-filtros">
        <label class="kt-select cg-busca">
          <Icone nome="busca" />
          <input type="search" placeholder="Buscar por número ou cliente" value={busca} onInput={(e) => setBusca((e.target as HTMLInputElement).value)} />
        </label>
        {lista && <span class="kt-filtros-estado">{lista.total} orçamento{lista.total === 1 ? '' : 's'}</span>}
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!lista && !erro && <Carregando />}
      {lista && lista.itens.length === 0 && (
        <Vazio icone="formulario" titulo={termo ? 'Nada encontrado' : 'Nenhum orçamento ainda'}>
          {termo ? 'Confira o número ou o nome do cliente.' : 'Os orçamentos gerados pela extensão no atendimento aparecem aqui.'}
        </Vazio>
      )}
      {lista && lista.itens.length > 0 && (
        <div class="kt-tabela-card kt-tabela-rolagem">
          <table class="kt-tabela">
            <thead>
              <tr>
                <th>Número</th>
                <th>Cliente</th>
                <th>Modelo</th>
                <th class="kt-num">Valor</th>
                <th>Atendente</th>
                <th>Data</th>
                <th>CRM</th>
                <th>Enviado</th>
                <th class="cg-col-acoes">Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.itens.map((o) => (
                <tr key={o.numero}>
                  <td>
                    <strong>{o.numero}</strong>
                  </td>
                  <td class="kt-celula-quebra">{o.cliente}</td>
                  <td>
                    <span class="kt-chip" title={`${o.modelo} (versão ${o.modeloVersao})`}>
                      {o.sigla}
                    </span>
                  </td>
                  <td class="kt-num">{dinheiro(o.valorCentavos / 100)}</td>
                  <td>{o.atendente}</td>
                  <td>{dataHora.format(new Date(o.criadoEm))}</td>
                  <td>{o.oportunidadeId ? <span class={`kt-selo ${o.gravadoNoCrm ? 'kt-selo-ok' : 'kt-selo-aviso'}`}>{o.gravadoNoCrm ? 'Gravado' : 'Pendente'}</span> : <span class="kt-muted">—</span>}</td>
                  <td>{o.enviadoEm ? <span class="kt-selo kt-selo-ok">Sim</span> : <span class="kt-muted">—</span>}</td>
                  <td class="cg-col-acoes">
                    <span class="cg-acoes-linha">
                      <button type="button" class="kt-link" onClick={() => verPdf(o)}>
                        PDF
                      </button>
                      <button
                        type="button"
                        class="kt-botao kt-botao-perigo kt-botao-pequeno"
                        title={`Excluir o orçamento ${o.numero}`}
                        aria-label={`Excluir o orçamento ${o.numero}`}
                        disabled={excluindo === o.numero}
                        onClick={() => excluir(o)}
                      >
                        <Icone nome="lixeira" tamanho={14} />
                        Excluir
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lista && paginas > 1 && (
        <div class="kt-paginacao">
          <button type="button" class="kt-botao kt-botao-fantasma kt-botao-pequeno" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
            Anterior
          </button>
          <span class="kt-muted">
            Página {pagina} de {paginas}
          </span>
          <button type="button" class="kt-botao kt-botao-fantasma kt-botao-pequeno" disabled={pagina >= paginas} onClick={() => setPagina(pagina + 1)}>
            Próxima
          </button>
        </div>
      )}
    </>
  );
}
