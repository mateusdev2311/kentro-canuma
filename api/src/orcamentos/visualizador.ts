/**
 * Página que mostra o PDF do orçamento sem o visualizador embutido do Chrome.
 *
 * Por quê: as extensões da Kentro rodam num iframe isolado (sandbox), e tudo o que elas abrem (guia nova,
 * diálogo de página externa) herda o isolamento. O Chrome recusa o visualizador de PDF nesse contexto
 * ("bloqueada pelo Chrome", ERR_BLOCKED_BY_CLIENT). Aqui o PDF é desenhado com o PDF.js (script comum), e a
 * página tem Baixar, Imprimir e Copiar link — com o link à mostra, caso o isolamento também bloqueie o download.
 */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function htmlVisualizador(dados: { numero: string; pdfUrl: string; nomeArquivo: string }): string {
  const numero = escapar(dados.numero);
  const pdf = escapar(dados.pdfUrl);
  const baixar = escapar(`${dados.pdfUrl}?baixar=1`);
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Orçamento ${numero} — Canumã</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: #525659; color: #1f1f1f; }
  header { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 14px; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
  header strong { margin-right: auto; font-size: 15px; }
  a.botao, button { display: inline-flex; align-items: center; gap: 6px; font: inherit; font-weight: 600; padding: 7px 12px; border-radius: 8px; border: 1px solid #c9ced6; background: #fff; color: #1f1f1f; text-decoration: none; cursor: pointer; }
  a.botao.principal { background: #1d6fb8; border-color: #1d6fb8; color: #fff; }
  #link { display: none; width: 100%; gap: 6px; align-items: center; font-size: 12.5px; }
  #link input { flex: 1; min-width: 0; padding: 6px 8px; border: 1px solid #c9ced6; border-radius: 6px; font: inherit; }
  main { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 16px 10px 30px; }
  canvas { max-width: 100%; height: auto; background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.35); }
  #estado { color: #fff; padding: 30px 10px; text-align: center; }
  #estado a { color: #fff; }
  @media print { header, #estado { display: none !important; } body { background: #fff; } main { padding: 0; gap: 0; } canvas { box-shadow: none; width: 100%; page-break-after: always; } }
</style>
</head>
<body>
<header>
  <strong>Orçamento ${numero}</strong>
  <a class="botao principal" href="${baixar}" download="${escapar(dados.nomeArquivo)}" id="baixar">⬇ Baixar PDF</a>
  <button type="button" id="imprimir">🖨 Imprimir</button>
  <button type="button" id="copiar">🔗 Copiar link</button>
  <div id="link"><span>Se o download não começar, copie o link e abra numa guia nova:</span><input readonly value="${pdf}"></div>
</header>
<main id="paginas"><p id="estado">Carregando o orçamento…</p></main>
<script src="${PDFJS}/pdf.min.js"></script>
<script>
(function () {
  var url = ${JSON.stringify(dados.pdfUrl)};
  var estado = document.getElementById('estado');
  var caixaLink = document.getElementById('link');
  var campo = caixaLink.querySelector('input');
  function mostrarLink() { caixaLink.style.display = 'flex'; campo.focus(); campo.select(); }
  document.getElementById('copiar').onclick = function () {
    var feito = function () { document.getElementById('copiar').textContent = '✓ Link copiado'; };
    mostrarLink();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(feito, function () { if (document.execCommand('copy')) feito(); }); }
      else if (document.execCommand('copy')) feito();
    } catch (e) {}
  };
  document.getElementById('imprimir').onclick = function () { try { window.print(); } catch (e) { mostrarLink(); } };
  // Num contexto isolado o download pode ser bloqueado sem aviso: deixa o link à mostra como saída.
  document.getElementById('baixar').addEventListener('click', function () { setTimeout(mostrarLink, 800); });
  if (!window.pdfjsLib) { estado.innerHTML = 'Não foi possível carregar o visualizador. <a href="' + url + '?baixar=1">Baixar o PDF</a>'; mostrarLink(); return; }
  pdfjsLib.GlobalWorkerOptions.workerSrc = ${JSON.stringify(`${PDFJS}/pdf.worker.min.js`)};
  pdfjsLib.getDocument({ url: url }).promise.then(function (doc) {
    estado.remove();
    var raiz = document.getElementById('paginas');
    var escala = Math.min(2, (window.devicePixelRatio || 1) * 1.5);
    var seguinte = function (n) {
      if (n > doc.numPages) return;
      doc.getPage(n).then(function (pagina) {
        var vista = pagina.getViewport({ scale: escala });
        var canvas = document.createElement('canvas');
        canvas.width = vista.width; canvas.height = vista.height;
        canvas.style.width = Math.min(vista.width / escala * 1.25, 900) + 'px';
        raiz.appendChild(canvas);
        pagina.render({ canvasContext: canvas.getContext('2d'), viewport: vista }).promise.then(function () { seguinte(n + 1); });
      });
    };
    seguinte(1);
  }, function () {
    estado.innerHTML = 'Não foi possível mostrar o orçamento aqui. Use Baixar PDF ou copie o link.';
    mostrarLink();
  });
})();
</script>
</body>
</html>`;
}
