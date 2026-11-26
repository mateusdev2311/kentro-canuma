import { useMemo, useState } from 'preact/hooks';
import { criarApi } from '../../comum/api';
import { Aviso } from '../../comum/componentes';
import { Icone, NomeIcone } from '../../comum/icones';
import type { CtxOmni, Omni } from '../../comum/omni';
import { AbaComercial } from './comercial';
import { AbaModelos } from './modelos';
import { AbaOrcamentos } from './orcamentos';
import { Filtro, FUNIS } from './tipos';
import { AbaVisaoGeral } from './visao-geral';

type Aba = 'visao' | 'comercial' | 'orcamentos' | 'modelos';

const ABAS: { id: Aba; rotulo: string; icone: NomeIcone }[] = [
  { id: 'visao', rotulo: 'Visão geral', icone: 'grafico' },
  { id: 'comercial', rotulo: 'Comercial', icone: 'funil' },
  { id: 'orcamentos', rotulo: 'Orçamentos', icone: 'formulario' },
  { id: 'modelos', rotulo: 'Modelos', icone: 'ajustes' },
];

export function App({ omni, ctx }: { omni: Omni; ctx: CtxOmni }) {
  const api = useMemo(() => criarApi(omni, ctx), [omni, ctx]);
  const [aba, setAba] = useState<Aba>('visao');
  const [filtro, setFiltro] = useState<Filtro>({ dias: 30, funil: 'todos' });
  const [versao, setVersao] = useState(0);
  const comFiltro = aba === 'visao' || aba === 'comercial';

  return (
    <main class="kt-admin">
      <header class="kt-topo">
        <span class="kt-marca">
          <Icone nome="grafico" tamanho={22} />
        </span>
        <div class="kt-topo-titulos">
          <h1>Canumã — Gestão</h1>
          <p class="kt-muted">Funil comercial, orçamentos e modelos. Só leitura do CRM: nada aqui altera oportunidades.</p>
        </div>
      </header>
      {!api ? (
        <Aviso tipo="erro">A extensão não recebeu os dados da instalação. Feche e abra de novo; se continuar, avise o suporte da Kentro.</Aviso>
      ) : (
        <>
          <nav class="kt-abas" role="tablist">
            {ABAS.map((a) => (
              <button key={a.id} type="button" role="tab" class="kt-aba" aria-selected={aba === a.id} onClick={() => setAba(a.id)}>
                <Icone nome={a.icone} tamanho={15} />
                {a.rotulo}
              </button>
            ))}
          </nav>
          {comFiltro && (
            <div class="kt-filtros">
              <label class="kt-select">
                <Icone nome="calendario" />
                <select value={filtro.dias} onChange={(e) => setFiltro({ ...filtro, dias: Number((e.target as HTMLSelectElement).value) })}>
                  <option value={7}>Últimos 7 dias</option>
                  <option value={30}>Últimos 30 dias</option>
                  <option value={90}>Últimos 90 dias</option>
                </select>
              </label>
              <label class="kt-select">
                <Icone nome="funil" />
                <select value={filtro.funil} onChange={(e) => setFiltro({ ...filtro, funil: (e.target as HTMLSelectElement).value })}>
                  {FUNIS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                    </option>
                  ))}
                </select>
              </label>
              {aba === 'visao' && (
                <button type="button" class="kt-botao kt-botao-fantasma kt-botao-pequeno" onClick={() => setVersao((v) => v + 1)}>
                  <Icone nome="atualizar" tamanho={14} />
                  Atualizar agora
                </button>
              )}
            </div>
          )}
          {aba === 'visao' && <AbaVisaoGeral api={api} omni={omni} filtro={filtro} versao={versao} />}
          {aba === 'comercial' && <AbaComercial api={api} filtro={filtro} />}
          {aba === 'orcamentos' && <AbaOrcamentos api={api} omni={omni} />}
          {aba === 'modelos' && <AbaModelos api={api} omni={omni} />}
        </>
      )}
    </main>
  );
}
