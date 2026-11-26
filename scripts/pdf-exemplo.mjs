// Gera PDFs de exemplo (dados fictícios) em exemplos/, a partir do build: `npm run build && npm run pdf:exemplo`.
// Serve para conferir o layout sem subir o serviço. A pasta exemplos/ fica fora do git.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const { MODELOS_INICIAIS } = require(join(raiz, 'dist', 'modelos', 'modelos-iniciais.js'));
const { validarDados } = require(join(raiz, 'dist', 'orcamentos', 'dados.js'));
const { montarDocumento } = require(join(raiz, 'dist', 'orcamentos', 'documento.js'));
const { renderizarPdf } = require(join(raiz, 'dist', 'orcamentos', 'pdf.js'));

const papel = readFileSync(join(raiz, 'api', 'assets', 'papel-timbrado.png'));
const saida = join(raiz, 'exemplos');
mkdirSync(saida, { recursive: true });

const escolhidos = process.argv.slice(2);
for (const [i, modelo] of MODELOS_INICIAIS.entries()) {
  if (escolhidos.length && !escolhidos.includes(modelo.id)) continue;
  const campos = Object.fromEntries(modelo.conteudo.campos.map((c) => [c.chave, c.padrao ?? (c.tipo === 'moeda' ? '1.300,00' : c.tipo === 'numero' ? '4' : 'Banheiro da suíte, apto 21')]));
  const { dados, erros } = validarDados(modelo.conteudo, {
    cabecalho: {
      cliente: 'Cliente Exemplo da Silva',
      documento: '123.456.789-09',
      endereco: 'Rua das Águas, 100 - Vila Mariana, São Paulo - SP, 04000-000',
      contato: 'Maria (11) 99999-0000',
      email: 'cliente@exemplo.com.br',
      acompanhamento: 'Zelador João',
    },
    campos,
    preco: {
      valorCentavos: 89000,
      pagamento: modelo.conteudo.caixa.pagamento,
      validadeDias: modelo.conteudo.caixa.validadeDias,
      horario: modelo.conteudo.caixa.horario,
    },
  });
  if (erros.length) console.warn(`${modelo.id}: ${erros.join(' ')}`);
  const doc = montarDocumento(modelo.conteudo, dados, {
    numero: `26-11-${String(900 + i).padStart(3, '0')}`,
    data: new Date(),
    atendenteNome: 'Valéria Teodoro',
    emailAtendente: 'comercial1@canuma.com.br',
    telefones: '(11) 94373-7770 · (19) 99830-1179',
  });
  const pdf = await renderizarPdf(doc, papel);
  writeFileSync(join(saida, `${modelo.id}.pdf`), pdf);
  console.log(`exemplos/${modelo.id}.pdf (${(pdf.length / 1024).toFixed(0)} KB)`);
}
