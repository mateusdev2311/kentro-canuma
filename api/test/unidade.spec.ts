import { emitirJwt, verificarJwt } from '../src/acesso/jwt';
import { lerConfig } from '../src/comum/config';
import { calcularMetricas, OportunidadeResumo } from '../src/crm/metricas';
import { MODELOS_INICIAIS } from '../src/modelos/modelos-iniciais';
import { validarConteudo } from '../src/modelos/validar';
import { centavosDe, moeda, validarDados } from '../src/orcamentos/dados';
import { montarDocumento, substituir } from '../src/orcamentos/documento';
import { anoMesDe, formatarNumero } from '../src/orcamentos/numeracao';

const SEGREDO = 'x'.repeat(40);

describe('JWT', () => {
  it('emite e confere', () => {
    const t = emitirJwt({ sub: '514', papel: 'atendente', ins: '31' }, SEGREDO, 60);
    expect(verificarJwt(t, SEGREDO)).toMatchObject({ sub: '514', papel: 'atendente', ins: '31' });
  });
  it('recusa assinatura de outro segredo, token adulterado e vencido', () => {
    const t = emitirJwt({ sub: '514', papel: 'atendente', ins: '31' }, SEGREDO, 60);
    expect(verificarJwt(t, 'y'.repeat(40))).toBeNull();
    const [c, , a] = t.split('.');
    const falso = Buffer.from(JSON.stringify({ sub: '1', papel: 'admin', ins: '32', iat: 0, exp: 9e9 })).toString('base64url');
    expect(verificarJwt(`${c}.${falso}.${a}`, SEGREDO)).toBeNull();
    expect(verificarJwt(t, SEGREDO, Date.now() + 61_000)).toBeNull();
  });
});

describe('config', () => {
  it('exige JWT_SEGREDO longo e monta as instalações', () => {
    expect(() => lerConfig({ DATABASE_URL: 'x', URL_PUBLICA: 'https://a', JWT_SEGREDO: 'curto' })).toThrow('32');
    const c = lerConfig({
      DATABASE_URL: 'x',
      URL_PUBLICA: 'https://a/',
      JWT_SEGREDO: SEGREDO,
      KENTRO_DOMINIO: 'https://Canuma.AtenderBem.com/',
      INSTALACAO_ORCAMENTOS_ID: '"10"',
      CANAL_TOKEN_ORCAMENTOS: 'abc',
      INSTALACAO_GESTAO_ID: '11',
      EMAILS_ATENDENTES: '{"514":"comercial1@canuma.com.br"}',
    });
    expect(c.urlPublica).toBe('https://a');
    expect(c.kentro.dominio).toBe('canuma.atenderbem.com');
    expect(c.kentro.mcpUrl).toBe('https://canuma.atenderbem.com/mcp');
    expect(c.kentro.instalacoes).toEqual([
      { id: '10', tokenCanal: 'abc', papel: 'atendente' },
      { id: '11', tokenCanal: '', papel: 'admin' },
    ]);
    expect(c.assinatura.emails['514']).toBe('comercial1@canuma.com.br');
  });
});

describe('dinheiro e numeração', () => {
  it('lê e formata reais', () => {
    expect(centavosDe('1.300,00')).toBe(130000);
    expect(centavosDe('1300')).toBe(130000);
    expect(centavosDe('R$ 890,5')).toBe(89050);
    expect(centavosDe('1,300.00')).toBeNull();
    expect(moeda(123456789)).toBe('1.234.567,89');
  });
  it('vira o mês pelo fuso de São Paulo', () => {
    // 01/12/2026 01:00 UTC ainda é 30/11 22:00 em São Paulo.
    expect(anoMesDe(new Date('2026-12-01T01:00:00Z'))).toBe('26-11');
    expect(anoMesDe(new Date('2026-12-01T04:00:00Z'))).toBe('26-12');
    expect(formatarNumero('26-11', 7)).toBe('26-11-007');
    expect(formatarNumero('26-11', 1234)).toBe('26-11-1234');
  });
});

describe('modelos iniciais', () => {
  it('são 15 (os 14 modelos e o orçamento curto), todos válidos, com ids únicos', () => {
    expect(MODELOS_INICIAIS).toHaveLength(15);
    expect(new Set(MODELOS_INICIAIS.map((m) => m.id)).size).toBe(15);
    for (const m of MODELOS_INICIAIS) expect([m.id, validarConteudo(m.conteudo)]).toEqual([m.id, []]);
  });
  it('não trazem dados de clientes dos .docx', () => {
    const tudo = JSON.stringify(MODELOS_INICIAIS);
    for (const pista of ['Edio', 'UPPING', 'Tirol', 'Araucárias', 'Macor', 'Fabiano', '042.296.068', '64.896.643']) expect(tudo).not.toContain(pista);
  });
  it('validarConteudo acusa placeholder sem campo e chave reservada', () => {
    const base = MODELOS_INICIAIS[0].conteudo;
    expect(validarConteudo({ ...base, escopo: ['Teste {{inexistente}}'] }).join(' ')).toContain('{{inexistente}}');
    expect(validarConteudo({ ...base, campos: [{ chave: 'valor', rotulo: 'X', tipo: 'texto' }] }).join(' ')).toContain('reservada');
  });
});

describe('documento', () => {
  const preventivo = MODELOS_INICIAIS.find((m) => m.id === 'teste-preventivo')!.conteudo;
  const bruto = {
    cabecalho: { cliente: 'Fulano', documento: '123.456.789-09', endereco: 'Rua A, 1', contato: 'Fulano (11) 9' },
    campos: { pavimentos: 'Térreo\n\n 1º andar ', valor_art: '1300', taxa_retorno: '' },
    preco: { valorCentavos: 789000, pagamento: '7 dias', validadeDias: 10, horario: 'Durante a semana' },
  };

  it('valida os obrigatórios do cabeçalho, do modelo e do preço', () => {
    const { erros } = validarDados(preventivo, { ...bruto, cabecalho: { ...bruto.cabecalho, documento: '123' }, preco: { ...bruto.preco, valorCentavos: 0 } });
    expect(erros.join(' | ')).toMatch(/CPF ou CNPJ inválido.*Taxa de retorno.*valor do serviço/);
  });

  it('monta o documento com campos, listas e caixa de preço', () => {
    const { dados, erros } = validarDados(preventivo, { ...bruto, campos: { ...bruto.campos, taxa_retorno: '450' } });
    expect(erros).toEqual([]);
    const d = montarDocumento(preventivo, dados, { numero: '26-11-001', data: new Date('2026-11-26T15:00:00Z'), atendenteNome: 'Valéria', emailAtendente: 'comercial1@canuma.com.br', telefones: 'tel' });
    expect(d.local).toBe('São Paulo, 26 de novembro de 2026');
    expect(d.cabecalho.map((l) => l.rotulo)).toEqual(['Cliente', 'Documento', 'Endereço', 'Contato', 'Orçamento']);
    expect(d.escopo.slice(-3)).toEqual([
      { tipo: 'subtitulo', texto: 'Pavimentos a serem testados' },
      { tipo: 'item', texto: 'Térreo' },
      { tipo: 'item', texto: '1º andar' },
    ]);
    // Texto literal do Word, com o valor do campo no lugar.
    expect(d.escopo.some((b) => b.texto.includes('taxa de R$ 450,00 reais pelo'))).toBe(true);
    // Caixa na ordem do Word do Teste Preventivo: valor, ART, horário, pagamento, validade.
    expect(d.caixa.map((l) => l.texto)).toEqual([
      'Valor dos testes: R$ 7.890,00',
      'Valor da ART: R$ 1.300,00',
      'Durante a semana',
      'Condições de Pagamento: 7 dias',
      'Validade da Proposta: 10 dias',
    ]);
    expect(d.caixa.map((l) => l.destaque)).toEqual([true, false, false, false, false]);
    expect(d.tituloTermos).toBe('CONDIÇÕES E TERMOS DE GARANTIA PARA REALIZAÇÃO DOS TESTES');
    expect(d.termos.at(-1)!.texto).toContain('por e-mail: comercial3@canuma.com.br,');
    expect(d.encerramento).toMatch(/^A Canumã agradece o contato/);
    // Assinatura do modelo (e-mail e telefones do Word), com o nome de quem gerou.
    expect(d.assinatura).toEqual({ nome: 'Valéria', linhas: ['www.canuma.com.br', 'comercial1@canuma.com.br', '(11) 94373-7770 (19) 99830-1179', 'facebook.com/canumaagua'] });
  });

  it('usa a linha "Telefone e E-mail" e a ordem do cabeçalho de cada modelo', () => {
    const { dados } = validarDados(preventivo, {
      ...bruto,
      cabecalho: { ...bruto.cabecalho, telefone: '(11) 9999-0000', email: 'a@b.com' },
      campos: { ...bruto.campos, taxa_retorno: '450' },
    });
    const d = montarDocumento(preventivo, dados, { numero: '26-11-001', data: new Date(), atendenteNome: 'x', emailAtendente: 'x', telefones: 'x' });
    expect(d.cabecalho.find((l) => l.rotulo === 'Telefone e E-mail')?.valor).toBe('(11) 9999-0000 / a@b.com');
    const cond = MODELOS_INICIAIS.find((m) => m.id === 'diagnostico-condominio')!.conteudo;
    expect(cond.cabecalho).toEqual(['cliente', 'endereco', 'contato', 'acompanhamento', 'email', 'documento', 'orcamento']);
  });

  it('substituir some com o placeholder vazio sem deixar espaço sobrando', () => {
    expect(substituir('Taxa: R$ 10,00 {{x}}', {})).toBe('Taxa: R$ 10,00');
    expect(substituir('Ambiente: {{a}}, caso haja', { a: '2 vestiários' })).toBe('Ambiente: 2 vestiários, caso haja');
  });
});

describe('métricas', () => {
  const op = (p: Partial<OportunidadeResumo>): OportunidadeResumo => ({
    id: Math.floor(Math.random() * 1e6),
    title: 'x',
    value: 0,
    origin: 1,
    fkPipeline: 1,
    fkStage: 1,
    status: 0,
    responsableid: 514,
    createdAt: '2026-11-10T13:00:00.000Z',
    ...p,
  });

  it('conta funil, taxas e descarta duplicados e spam da base', () => {
    const ops = [
      op({ status: 1, fkStage: 58, origin: 2 }), // ganho
      op({ status: 0, fkStage: 27 }), // proposta, aberta
      op({ status: 2, fkStage: 41, closereason: 'Inatividade' }), // perdida no atendimento
      op({ status: 2, fkStage: 1, closereason: 'Valor Alto' }), // perdida no lead
      op({ status: 2, fkStage: 1, closereason: 'Cliente duplicado' }), // descartada
      op({ status: 0, fkStage: 22, fkPipeline: 8 }), // Outros: fora do funil comercial
    ];
    const m = calcularMetricas(ops, [], { inicio: '2026-11-01', fim: '2026-11-30', funil: 'todos' }, new Map([[514, 'Valéria']]));
    expect(m.cartoes).toMatchObject({ leads: 5, descartados: 1, ganhos: 1, perdidos: 2, abertos: 2, taxaGanho: 20, perdaNaQualificacao: 40 });
    expect(m.funil.map((f) => [f.fase, f.quantidade])).toEqual([
      ['Lead', 4],
      ['Atendimento', 3],
      ['Proposta', 2],
      ['Negociação', 1],
      ['Ganho', 1],
    ]);
    expect(m.funil[1].passagem).toBe(75);
    expect(m.motivosPerda[0]).toEqual({ rotulo: 'Cliente duplicado', valor: 1 });
    expect(m.responsaveis[0]).toMatchObject({ nome: 'Valéria', leads: 5, ganhos: 1 });
    expect(m.origens.find((o) => o.rotulo === 'Google')).toEqual({ rotulo: 'Google', valor: 1, ganhos: 1 });
    expect(m.leadsPorDia).toEqual([{ dia: '2026-11-10', valor: 5 }]);
  });
});
