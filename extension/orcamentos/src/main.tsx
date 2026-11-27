import { render } from 'preact';
import '../../comum/estilo.css';
import { CtxOmni, sdk } from '../../comum/omni';
import { App } from './app';
import './orcamento.css';

const omni = sdk();

/** No painel lateral a altura é a que a extensão pede: acompanha o conteúdo (lista, formulário, prévia). */
function acompanharAltura(el: HTMLElement) {
  if (!omni.ui.resize || typeof ResizeObserver === 'undefined') return;
  let ultima = 0;
  const medir = () => {
    const altura = Math.ceil(el.getBoundingClientRect().height);
    if (altura && altura !== ultima) {
      ultima = altura;
      omni.ui.resize!(altura).catch(() => {});
    }
  };
  new ResizeObserver(medir).observe(el);
  medir();
}

omni.ready(async (recebido) => {
  const ctx: CtxOmni = recebido ?? {};
  // No painel lateral o contexto pode vir sem o nome do atendente (o orçamento sairia "Usuário 519").
  if (!ctx.user?.name && omni.session?.getUser) {
    try {
      const u = await omni.session.getUser();
      ctx.user = { ...ctx.user, ...(u.id != null && ctx.user?.id == null ? { id: u.id } : {}), name: u.name || ctx.user?.name };
    } catch {
      // segue sem o nome
    }
  }
  const raiz = document.getElementById('app')!;
  render(<App omni={omni} ctx={ctx} />, raiz);
  acompanharAltura(raiz);
});
