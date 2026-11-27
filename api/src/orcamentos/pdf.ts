import PDFDocument from 'pdfkit';
import { Bloco, Documento } from './documento';

// A4 em pontos. O papel timbrado (logo em cima, faixa azul embaixo) é o fundo de cada página;
// o texto fica entre o logo (até ~130 pt) e a faixa (a partir de ~752 pt).
const LARGURA = 595.28;
const ALTURA = 841.89;
const MARGEM = { topo: 134, base: 100, esquerda: 70, direita: 70 };
const AREA = LARGURA - MARGEM.esquerda - MARGEM.direita;
const LIMITE = ALTURA - MARGEM.base;

// Cores dos modelos em Word.
const AZUL = '#4F81BD';
const VERDE = '#76923C';
const ASSINATURA = '#336EB4';
const TEXTO = '#1F1F1F';
const CINZA = '#6B6B6B';

const NORMAL = 'Helvetica';
const NEGRITO = 'Helvetica-Bold';

type Pdf = PDFKit.PDFDocument;

/** Garante espaço para `altura` na página; se não couber, começa outra. */
function reservar(doc: Pdf, altura: number): void {
  if (doc.y + altura > LIMITE) doc.addPage();
}

function titulo(doc: Pdf, texto: string, cor = AZUL, tamanho = 11): void {
  doc.font(NEGRITO).fontSize(tamanho);
  reservar(doc, doc.heightOfString(texto, { width: AREA }) + 24);
  doc.moveDown(0.6).fillColor(cor).text(texto, MARGEM.esquerda, doc.y, { width: AREA });
  doc.moveDown(0.35).fillColor(TEXTO).font(NORMAL);
}

function paragrafo(doc: Pdf, texto: string, opcoes: { negrito?: boolean; tamanho?: number } = {}): void {
  doc.font(opcoes.negrito ? NEGRITO : NORMAL).fontSize(opcoes.tamanho ?? 10).fillColor(TEXTO);
  reservar(doc, doc.currentLineHeight(true) * 2);
  doc.text(texto, MARGEM.esquerda, doc.y, { width: AREA, align: 'justify', lineGap: 1.5 });
  doc.moveDown(0.35);
}

/** Item com marcador. O marcador e a primeira linha ficam sempre na mesma página. */
function item(doc: Pdf, texto: string, recuo: number, marcador: string, tamanho = 10): void {
  doc.font(NORMAL).fontSize(tamanho).fillColor(TEXTO);
  reservar(doc, doc.currentLineHeight(true) * 2);
  const x = MARGEM.esquerda + recuo;
  const y = doc.y;
  doc.fillColor(AZUL).text(marcador, x, y, { lineBreak: false });
  doc.fillColor(TEXTO).text(texto, x + 12, y, { width: AREA - recuo - 12, align: 'justify', lineGap: 1.5 });
  doc.moveDown(0.25);
}

function desenharBlocos(doc: Pdf, blocos: Bloco[], tamanho = 10): void {
  for (const b of blocos) {
    if (b.tipo === 'subtitulo') {
      doc.font(NEGRITO).fontSize(tamanho);
      reservar(doc, doc.currentLineHeight(true) * 3);
      doc.moveDown(0.3).fillColor(AZUL).text(b.texto, MARGEM.esquerda, doc.y, { width: AREA });
      doc.moveDown(0.25).fillColor(TEXTO);
    } else if (b.tipo === 'paragrafo') paragrafo(doc, b.texto, { tamanho });
    else if (b.tipo === 'subitem') item(doc, b.texto, 18, '–', tamanho);
    else item(doc, b.texto, 4, '•', tamanho);
  }
}

function caixaDePreco(doc: Pdf, caixa: Documento['caixa']): void {
  const pad = 12;
  const largura = AREA;
  const linhas = caixa.map((l) => l.texto);
  const destaque = (i: number) => caixa[i].destaque;
  doc.fontSize(10.5);
  const alturas = linhas.map((l, i) => doc.font(destaque(i) ? NEGRITO : NORMAL).fontSize(destaque(i) ? 11.5 : 10.5).heightOfString(l, { width: largura - pad * 2 }) + 3);
  const altura = alturas.reduce((a, b) => a + b, 0) + pad * 2;
  doc.moveDown(0.6);
  reservar(doc, altura + 8);
  const y = doc.y;
  doc.save().roundedRect(MARGEM.esquerda, y, largura, altura, 6).lineWidth(1).fillAndStroke('#F3F7FC', AZUL).restore();
  let yLinha = y + pad;
  linhas.forEach((l, i) => {
    doc
      .font(destaque(i) ? NEGRITO : NORMAL)
      .fontSize(destaque(i) ? 11.5 : 10.5)
      .fillColor(AZUL)
      .text(l, MARGEM.esquerda + pad, yLinha, { width: largura - pad * 2 });
    yLinha += alturas[i];
  });
  doc.x = MARGEM.esquerda;
  doc.y = y + altura + 6;
  doc.fillColor(TEXTO);
}

/**
 * Desenha o orçamento. `papel` é o PNG do papel timbrado (opcional: sem ele, sai em branco com o mesmo layout).
 * Devolve o PDF inteiro em memória (fica guardado no banco: o contêiner do Doca não tem disco persistente).
 */
export function renderizarPdf(d: Documento, papel: Buffer | null): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: MARGEM.topo, bottom: MARGEM.base, left: MARGEM.esquerda, right: MARGEM.direita },
      autoFirstPage: false,
      bufferPages: true,
      info: { Title: `Orçamento ${d.numero} — Canumã`, Author: 'Canumã', Subject: d.titulo },
    });
    const partes: Buffer[] = [];
    doc.on('data', (p: Buffer) => partes.push(p));
    doc.on('end', () => resolver(Buffer.concat(partes)));
    doc.on('error', rejeitar);

    // Aberta uma vez: todas as páginas apontam para a mesma imagem dentro do PDF.
    // (openImage existe no pdfkit, mas falta nos tipos; doc.image aceita o objeto devolvido.)
    const fundo = papel ? ((doc as unknown as { openImage(b: Buffer): unknown }).openImage(papel) as Buffer) : null;
    doc.on('pageAdded', () => {
      if (fundo) doc.image(fundo, 0, 0, { width: LARGURA, height: ALTURA });
      doc.x = MARGEM.esquerda;
      doc.y = MARGEM.topo;
    });

    try {
      doc.addPage();

      // Local e data, cabeçalho do cliente
      doc.font(NORMAL).fontSize(10).fillColor(TEXTO).text(d.local, MARGEM.esquerda, doc.y, { width: AREA });
      doc.moveDown(0.8);
      for (const linha of d.cabecalho) {
        doc.font(NEGRITO).fontSize(10).fillColor(TEXTO).text(`${linha.rotulo}: `, MARGEM.esquerda, doc.y, { continued: true, width: AREA });
        doc.font(NORMAL).text(linha.valor);
        doc.moveDown(0.15);
      }

      if (d.institucional) {
        titulo(doc, d.institucional.titulo, VERDE, 10.5);
        d.institucional.paragrafos.forEach((p, i) => paragrafo(doc, p, { negrito: i === 2 }));
        paragrafo(doc, d.institucional.chamada, { negrito: true });
      }

      if (d.introducao.length) {
        doc.moveDown(0.6);
        d.introducao.forEach((p) => paragrafo(doc, p));
      }
      titulo(doc, d.titulo);
      desenharBlocos(doc, d.escopo);
      caixaDePreco(doc, d.caixa);
      if (d.observacoes.length) desenharBlocos(doc, d.observacoes);

      titulo(doc, d.tituloTermos, AZUL, 10);
      desenharBlocos(doc, d.termos, 8.8);

      // Encerramento e assinatura juntos, sem quebrar
      doc.moveDown(0.6);
      doc.font(NORMAL).fontSize(10);
      const alturaFinal = doc.heightOfString(d.encerramento, { width: AREA }) + 22 + 16 * (d.assinatura.linhas.length + 1);
      reservar(doc, alturaFinal);
      paragrafo(doc, d.encerramento);
      paragrafo(doc, 'Atenciosamente,');
      doc.moveDown(0.4);
      doc.font(NEGRITO).fontSize(11).fillColor(ASSINATURA).text(d.assinatura.nome, MARGEM.esquerda, doc.y, { width: AREA });
      doc.font(NORMAL).fontSize(9.5);
      for (const l of d.assinatura.linhas) doc.text(l, { width: AREA });

      // Número e página no topo direito de todas as páginas (o canto do logo é o esquerdo)
      const { start, count } = doc.bufferedPageRange();
      for (let i = start; i < start + count; i++) {
        doc.switchToPage(i);
        doc
          .font(NORMAL)
          .fontSize(8)
          .fillColor(CINZA)
          .text(`Orçamento ${d.numero} · página ${i - start + 1} de ${count}`, MARGEM.esquerda, 56, {
            width: AREA,
            align: 'right',
            lineBreak: false,
            height: 10,
          });
      }
      doc.end();
    } catch (erro) {
      rejeitar(erro);
    }
  });
}
