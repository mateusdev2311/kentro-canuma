import { useEffect, useState } from 'preact/hooks';
import { Api, mensagemDeErro } from '../../comum/api';
import { Aviso, Avatar, Carregando, Vazio } from '../../comum/componentes';
import { inteiro, percentual } from '../../comum/formato';
import { BarrasHorizontais } from './graficos';
import { Filtro, Metricas, Parada, periodo } from './tipos';

function Paradas({ api, funil }: { api: Api; funil: string }) {
  const [dados, setDados] = useState<{ itens: Parada[]; analisadas: number; total: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    setDados(null);
    setErro(null);
    api<{ itens: Parada[]; analisadas: number; total: number }>(`/gestao/paradas?funil=${funil}&dias=3`, { timeout: 90_000 }).then(setDados, (e) => setErro(mensagemDeErro(e)));
  }, [api, funil]);

  return (
    <section class="kt-card">
      <header class="kt-card-topo">
        <div class="kt-card-titulos">
          <h2>Oportunidades paradas há mais de 3 dias</h2>
          <p class="kt-muted">Abertas e sem mudar de etapa. O número é o da oportunidade no CRM.</p>
        </div>
      </header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!dados && !erro && <Carregando texto="Conferindo as oportunidades abertas…" />}
      {dados && dados.itens.length === 0 && <Vazio icone="check" titulo="Nenhuma oportunidade parada" />}
      {dados && dados.itens.length > 0 && (
        <div class="kt-tabela-rolagem">
          <table class="kt-tabela">
            <thead>
              <tr>
                <th>Oportunidade</th>
                <th>Etapa</th>
                <th>Responsável</th>
                <th class="kt-num">Parada há</th>
              </tr>
            </thead>
            <tbody>
              {dados.itens.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.titulo} <span class="kt-muted">#{p.id}</span>
                  </td>
                  <td>{p.etapa}</td>
                  <td>{p.responsavel}</td>
                  <td class="kt-num">
                    <span class={`kt-selo ${p.dias >= 7 ? 'kt-selo-erro' : 'kt-selo-aviso'}`}>{p.dias} dias</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {dados && dados.total > dados.analisadas && (
        <p class="kt-muted">
          Conferidas as {dados.analisadas} oportunidades abertas mais recentes, de {dados.total}.
        </p>
      )}
    </section>
  );
}

export function AbaComercial({ api, filtro }: { api: Api; filtro: Filtro }) {
  const [dados, setDados] = useState<Metricas | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const { inicio, fim } = periodo(filtro.dias);
    setDados(null);
    setErro(null);
    api<Metricas>(`/gestao/metricas?inicio=${inicio}&fim=${fim}&funil=${filtro.funil}`, { timeout: 60_000 }).then(setDados, (e) => setErro(mensagemDeErro(e)));
  }, [api, filtro]);

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!dados) return <Carregando texto="Lendo o CRM da Canumã…" />;
  if (!dados.crm) return <Aviso tipo="info">A leitura do CRM ainda não foi configurada no serviço.</Aviso>;

  return (
    <>
      <div class="kt-graficos">
        <BarrasHorizontais
          titulo="Leads por origem"
          barras={dados.origens.map((o) => ({ rotulo: o.rotulo, valor: o.valor, detalhe: `${o.ganhos} ganho${o.ganhos === 1 ? '' : 's'}` }))}
          formatar={inteiro}
        />
        <BarrasHorizontais
          titulo="Motivos de perda"
          subtitulo="Inclui duplicados e spam, que ficam fora das taxas."
          barras={dados.motivosPerda.map((m) => ({ rotulo: m.rotulo, valor: m.valor }))}
          formatar={inteiro}
        />
      </div>

      <section class="kt-card">
        <header class="kt-card-topo">
          <div class="kt-card-titulos">
            <h2>Desempenho por responsável</h2>
            <p class="kt-muted">Oportunidades criadas no período, pelo responsável atual.</p>
          </div>
        </header>
        <div class="kt-tabela-rolagem">
          <table class="kt-tabela">
            <thead>
              <tr>
                <th>Responsável</th>
                <th class="kt-num">Leads</th>
                <th class="kt-num">Em aberto</th>
                <th class="kt-num">Ganhos</th>
                <th class="kt-num">Perdidos</th>
                <th class="kt-num">Taxa de ganho</th>
              </tr>
            </thead>
            <tbody>
              {dados.responsaveis.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span class="kt-pessoa">
                      <Avatar nome={r.nome} />
                      {r.nome}
                    </span>
                  </td>
                  <td class="kt-num">{inteiro(r.leads)}</td>
                  <td class="kt-num">{inteiro(r.abertos)}</td>
                  <td class="kt-num">{inteiro(r.ganhos)}</td>
                  <td class="kt-num">{inteiro(r.perdidos)}</td>
                  <td class="kt-num">{percentual(r.leads ? (r.ganhos / r.leads) * 100 : null, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Paradas api={api} funil={filtro.funil} />
      <p class="kt-muted cg-rodape">
        Leads por segmento (síndico, facility, piscineiro…) entram quando a Bruna passar a preencher o formulário "Cadastros profissionais" (frente 2 do projeto).
      </p>
    </>
  );
}
