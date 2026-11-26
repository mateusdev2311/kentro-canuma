import { useEffect, useState } from 'preact/hooks';
import { Api, mensagemDeErro } from '../../comum/api';
import { Aviso, Carregando } from '../../comum/componentes';
import { compacto, diaLongo, dinheiro, dinheiroCompacto, haQuanto, inteiro, percentual, variacao } from '../../comum/formato';
import { Icone, NomeIcone } from '../../comum/icones';
import { avisar, Omni } from '../../comum/omni';
import { GraficoColunas } from './graficos';
import { diasCompletos, Filtro, LinhaBase, Metricas, periodo } from './tipos';

function Indicador({
  icone,
  rotulo,
  valor,
  atual,
  base,
  melhorQuandoSobe = true,
  rodape,
  pontos,
}: {
  icone: NomeIcone;
  rotulo: string;
  valor: string;
  atual?: number | null;
  base?: number | null;
  melhorQuandoSobe?: boolean;
  rodape?: string;
  pontos?: boolean;
}) {
  // Taxas: a variação é em pontos percentuais (30% → 36% = +6 p.p.), não em % da taxa.
  const v = atual != null && base != null ? (pontos ? null : variacao(atual, base, melhorQuandoSobe)) : null;
  const pp = pontos && atual != null && base != null ? Math.round((atual - base) * 10) / 10 : null;
  const bomPp = pp == null || pp === 0 ? null : pp > 0 === melhorQuandoSobe;
  return (
    <div class="kt-indicador">
      <div class="kt-indicador-topo">
        <span class="kt-indicador-icone">
          <Icone nome={icone} tamanho={16} />
        </span>
        <span class="kt-indicador-rotulo">{rotulo}</span>
      </div>
      <div class="kt-indicador-valor">{valor}</div>
      <div class="kt-indicador-rodape">
        {v && (
          <span class={`kt-delta ${v.bom == null ? 'kt-delta-neutro' : v.bom ? 'kt-delta-bom' : 'kt-delta-ruim'}`} title="Contra a linha de base">
            <Icone nome={v.direcao === 'sobe' ? 'sobe' : v.direcao === 'desce' ? 'desce' : 'igual'} tamanho={12} />
            {v.texto}
          </span>
        )}
        {pp != null && (
          <span class={`kt-delta ${bomPp == null ? 'kt-delta-neutro' : bomPp ? 'kt-delta-bom' : 'kt-delta-ruim'}`} title="Contra a linha de base">
            {pp > 0 ? '+' : ''}
            {pp.toLocaleString('pt-BR')} p.p.
          </span>
        )}
        {rodape && <span class="kt-muted">{rodape}</span>}
      </div>
    </div>
  );
}

function Funil({ etapas }: { etapas: Metricas['funil'] }) {
  const maximo = Math.max(...etapas.map((e) => e.quantidade), 1);
  return (
    <figure class="kt-grafico kt-funil">
      <figcaption class="kt-grafico-topo">
        <div>
          <h3>Até onde os leads chegaram</h3>
          <p class="kt-muted">Pela etapa atual ou a de fechamento de cada oportunidade criada no período.</p>
        </div>
      </figcaption>
      <table class="kt-funil-tabela">
        <tbody>
          {etapas.map((e) => (
            <tr key={e.fase}>
              <th scope="row">{e.fase}</th>
              <td class="kt-funil-barra-celula">
                <div class="kt-funil-trilho">
                  <div class="kt-funil-barra" style={{ width: `${Math.max(e.quantidade > 0 ? 1.5 : 0, (e.quantidade / maximo) * 100)}%` }} />
                </div>
              </td>
              <td class="kt-num kt-funil-valor">{inteiro(e.quantidade)}</td>
              <td class="kt-num">{e.passagem != null && <span class="kt-funil-passagem" title="Passagem da fase anterior">{percentual(e.passagem, 0)}</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function AbaVisaoGeral({ api, omni, filtro, versao }: { api: Api; omni: Omni; filtro: Filtro; versao: number }) {
  const [dados, setDados] = useState<Metricas | null>(null);
  const [base, setBase] = useState<LinhaBase | null | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);

  useEffect(() => {
    const { inicio, fim } = periodo(filtro.dias);
    setErro(null);
    setDados(null);
    api<Metricas>(`/gestao/metricas?inicio=${inicio}&fim=${fim}&funil=${filtro.funil}${versao ? '&atualizar=1' : ''}`, { timeout: 60_000 }).then(setDados, (e) =>
      setErro(mensagemDeErro(e)),
    );
  }, [api, filtro, versao]);

  useEffect(() => {
    api<{ linhaBase: LinhaBase | null }>('/gestao/linha-base').then(
      (r) => setBase(r.linhaBase),
      () => setBase(null),
    );
  }, [api]);

  const gravarBase = async () => {
    const r = await omni.ui
      .confirm({
        title: 'Linha de base',
        message: 'Gravar a fotografia dos últimos 90 dias como linha de base? Os cartões passam a comparar com ela.',
        okLabel: 'Gravar',
        cancelLabel: 'Cancelar',
      })
      .catch(() => ({ confirmed: false }));
    if (!r.confirmed) return;
    setGravando(true);
    try {
      const { inicio, fim } = periodo(90);
      const g = await api<{ linhaBase: LinhaBase }>('/gestao/linha-base', { method: 'POST', body: { inicio, fim }, timeout: 60_000 });
      setBase(g.linhaBase);
      avisar('Linha de base gravada.');
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setGravando(false);
    }
  };

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!dados) return <Carregando texto="Lendo o CRM da Canumã…" />;
  const c = dados.cartoes;
  // Contagens da base na mesma escala do período escolhido (a base cobre 90 dias; o filtro, 7 a 90).
  const dias = (i: string, f: string) => Math.round((Date.parse(f) - Date.parse(i)) / 86_400_000) + 1;
  const escala = base ? dias(dados.periodo.inicio, dados.periodo.fim) / dias(base.inicio, base.fim) : 1;
  const b = base
    ? {
        ...base.cartoes,
        leads: base.cartoes.leads * escala,
        orcamentos: base.cartoes.orcamentos * escala,
        valorOrcadoCentavos: base.cartoes.valorOrcadoCentavos * escala,
        ganhos: base.cartoes.ganhos * escala,
      }
    : undefined;

  return (
    <>
      {!dados.crm && (
        <Aviso tipo="info">A leitura do CRM ainda não foi configurada no serviço: o painel mostra só os orçamentos gerados pela extensão.</Aviso>
      )}
      <div class="kt-indicadores">
        <Indicador icone="usuarios" rotulo="Leads no período" valor={inteiro(c.leads)} atual={c.leads} base={b?.leads} rodape={c.descartados ? `${c.descartados} duplicados/spam fora` : undefined} />
        <Indicador icone="formulario" rotulo="Orçamentos gerados" valor={inteiro(c.orcamentos)} atual={c.orcamentos} base={b?.orcamentos} />
        <Indicador icone="dinheiro" rotulo="Valor orçado" valor={dinheiroCompacto(c.valorOrcadoCentavos / 100)} atual={c.valorOrcadoCentavos} base={b?.valorOrcadoCentavos} />
        <Indicador icone="check" rotulo="Ganhos (agendados)" valor={inteiro(c.ganhos)} atual={c.ganhos} base={b?.ganhos} rodape={`${inteiro(c.abertos)} em aberto`} />
        <Indicador icone="alvo" rotulo="Taxa de ganho" valor={percentual(c.taxaGanho, 1)} atual={c.taxaGanho} base={b?.taxaGanho} pontos rodape="Referência atual: 30 a 35%" />
        <Indicador
          icone="desce"
          rotulo="Perdidos na qualificação"
          valor={percentual(c.perdaNaQualificacao, 1)}
          atual={c.perdaNaQualificacao}
          base={b?.perdaNaQualificacao}
          melhorQuandoSobe={false}
          pontos
          rodape="Referência atual: cerca de 50%"
        />
      </div>

      <div class="kt-graficos">
        {dados.crm && <Funil etapas={dados.funil} />}
        {dados.crm && (
          <GraficoColunas
            titulo="Leads por dia"
            resumo={inteiro(c.leads)}
            pontos={diasCompletos(dados.periodo.inicio, dados.periodo.fim, dados.leadsPorDia)}
            formatar={(v) => `${inteiro(v)} lead${v === 1 ? '' : 's'}`}
            formatarEixo={(v) => (Number.isInteger(v) ? compacto(v) : v.toLocaleString('pt-BR'))}
          />
        )}
        <GraficoColunas
          titulo="Orçamentos por dia"
          resumo={dinheiro(c.valorOrcadoCentavos / 100)}
          pontos={diasCompletos(dados.periodo.inicio, dados.periodo.fim, dados.orcamentosPorDia)}
          formatar={(v) => `${inteiro(v)} orçamento${v === 1 ? '' : 's'}`}
          formatarEixo={(v) => (Number.isInteger(v) ? compacto(v) : v.toLocaleString('pt-BR'))}
        />
      </div>

      <section class="kt-card cg-base">
        <header class="kt-card-topo">
          <span class="kt-card-icone">
            <Icone nome="historico" tamanho={18} />
          </span>
          <div class="kt-card-titulos">
            <h2>Linha de base</h2>
            <p class="kt-muted">
              {base
                ? `Fotografia de ${diaLongo(base.inicio)} a ${diaLongo(base.fim)}, gravada ${haQuanto(base.criadaEm)}. As setas dos cartões comparam com ela.`
                : 'Grave a fotografia de hoje (últimos 90 dias) antes de ligar as automações, para medir o ganho do projeto.'}
            </p>
          </div>
          <div class="kt-card-acoes">
            <button type="button" class="kt-botao kt-botao-secundario" disabled={gravando || !dados.crm} onClick={gravarBase}>
              {gravando ? 'Gravando…' : base ? 'Gravar de novo' : 'Gravar linha de base'}
            </button>
          </div>
        </header>
      </section>
      <p class="kt-muted cg-rodape">Calculado {haQuanto(dados.calculadoEm)} · os números são guardados por 15 minutos.</p>
    </>
  );
}
