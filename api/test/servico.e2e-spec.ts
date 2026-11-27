import { createHash, randomBytes } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { ModelosService } from '../src/modelos/modelos.service';
import { anoMesDe } from '../src/orcamentos/numeracao';
import { criarAppDeTeste, DOMINIO, entrar, INSTALACAO_GES, INSTALACAO_ORC, kentroFalsa, limparBanco } from './app';

const prisma = new PrismaClient();
const MES = anoMesDe(new Date());

const PEDIDO = {
  modeloId: 'infiltracao',
  oportunidadeId: 6805,
  chatId: 900,
  contatoTelefone: '5511985225551',
  cabecalho: {
    cliente: 'Cliente Teste',
    documento: '123.456.789-09',
    endereco: 'Rua das Águas, 100 - São Paulo - SP',
    contato: 'Maria (11) 99999-0000',
    email: 'cliente@teste.com',
  },
  campos: { ambiente: 'Banheiro da suíte, apto 21' },
  preco: { valorCentavos: 89000, pagamento: 'Boleto em 3 dias', validadeDias: 10, horario: 'Segunda a sexta' },
};

describe('serviço Canumã', () => {
  let app: INestApplication;
  let kentro: ReturnType<typeof kentroFalsa>;
  let http: ReturnType<typeof request>;

  beforeAll(async () => {
    await limparBanco(prisma);
    kentro = kentroFalsa({
      ferramentas: {
        opportunities_list: (args) =>
          args.pipelineId === 1
            ? {
                count: 3,
                opportunities: [
                  { id: 1, title: 'A', value: 0, origin: 2, fkPipeline: 1, fkStage: 27, status: 0, responsableid: 514, createdAt: new Date().toISOString() },
                  { id: 2, title: 'B', value: 0, origin: 5, fkPipeline: 1, fkStage: 41, status: 2, responsableid: 514, closereason: 'Inatividade', createdAt: new Date().toISOString() },
                  { id: 3, title: 'C', value: 0, origin: 5, fkPipeline: 1, fkStage: 1, status: 2, responsableid: 0, closereason: 'Cliente duplicado', createdAt: new Date().toISOString() },
                ],
              }
            : { count: 0, opportunities: [] },
        opportunities_get: () => ({ stagebegintime: Math.floor(Date.now() / 1000) - 10 * 86_400, fkStage: 27 }),
        users_list: () => ({ users: [{ id: 514, name: 'Valéria Teodoro' }] }),
      },
    });
    app = await criarAppDeTeste({}, { fetch: kentro.fetch });
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  describe('login pelo canal', () => {
    it('publica o nonce só para o usuário, no canal da instalação, e troca por um JWT', async () => {
      const token = await entrar(app, kentro, '514');
      const pub = kentro.publicacoes.at(-1)!;
      expect(pub.url).toBe(`https://${DOMINIO}/api/extensions/${INSTALACAO_ORC}/channel`);
      expect(pub.token).toBe('token-canal-orc');
      expect(pub.corpo).toMatchObject({ topic: 'canuma-auth', to: 'user:514' });
      expect(token.split('.')).toHaveLength(3);
    });

    it('recusa nonce errado, clientNonce errado e desafio repetido', async () => {
      const clientNonce = randomBytes(32).toString('base64url');
      const hash = createHash('sha256').update(clientNonce).digest('hex');
      const pedir = async () => (await http.post('/auth/desafio').send({ userId: 514, installId: 31, instanceDomain: DOMINIO, clientNonceHash: hash }).expect(200)).body.cid;

      const cid1 = await pedir();
      await http.post('/auth/verificar').send({ cid: cid1, nonce: 'x'.repeat(43), clientNonce }).expect(401);
      // O desafio vale uma vez só: mesmo com o nonce certo, depois de uma tentativa errada, acabou.
      await http.post('/auth/verificar').send({ cid: cid1, nonce: kentro.publicacoes.at(-1)!.corpo.payload.nonce, clientNonce }).expect(401);

      const cid2 = await pedir();
      await http.post('/auth/verificar').send({ cid: cid2, nonce: kentro.publicacoes.at(-1)!.corpo.payload.nonce, clientNonce: 'y'.repeat(43) }).expect(401);
    });

    it('recusa outra instância e instalação desconhecida', async () => {
      const hash = 'a'.repeat(64);
      const r1 = await http.post('/auth/desafio').send({ userId: 1, installId: 31, instanceDomain: 'outra.atenderbem.com', clientNonceHash: hash }).expect(403);
      expect(r1.body.erro.codigo).toBe('INSTANCIA_DESCONHECIDA');
      const r2 = await http.post('/auth/desafio').send({ userId: 1, installId: 99, instanceDomain: DOMINIO, clientNonceHash: hash }).expect(403);
      expect(r2.body.erro.codigo).toBe('INSTALACAO_DESCONHECIDA');
    });

    it('sem sessão as rotas respondem 401, e a extensão do atendente não entra na Gestão', async () => {
      await http.get('/modelos').expect(401);
      const atendente = await entrar(app, kentro, '512');
      const r = await http.get('/gestao/linha-base').set('Authorization', `Bearer ${atendente}`).expect(403);
      expect(r.body.erro.codigo).toBe('SO_ADMIN');
    });
  });

  describe('modelos', () => {
    it('carrega os 15 modelos na subida e não duplica numa segunda carga', async () => {
      const token = await entrar(app, kentro);
      const r = await http.get('/modelos').set('Authorization', `Bearer ${token}`).expect(200);
      expect(r.body.modelos).toHaveLength(15);
      expect(r.body.modelos[0]).toMatchObject({ id: 'consumo-alto-residencial', sigla: 'C ALT', versao: 1, original: true });
      expect(await app.get(ModelosService).carregarIniciais()).toBe(0);
    });

    it('os originais não se editam (só escondem); o caminho é criar um modelo novo a partir deles', async () => {
      const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
      const { body } = await http.get('/modelos/todos').set('Authorization', `Bearer ${admin}`).expect(200);
      const piscina = body.modelos.find((m: { id: string }) => m.id === 'piscina');

      const recusa = await http
        .put('/modelos/piscina')
        .set('Authorization', `Bearer ${admin}`)
        .send({ conteudo: { ...piscina.conteudo, caixa: { ...piscina.conteudo.caixa, validadeDias: 10 } } })
        .expect(409);
      expect(recusa.body.erro.codigo).toBe('MODELO_ORIGINAL');
      await http.put('/modelos/piscina').set('Authorization', `Bearer ${admin}`).send({ ativo: false }).expect(200);
      await http.put('/modelos/piscina').set('Authorization', `Bearer ${admin}`).send({ ativo: true }).expect(200);

      const novo = await http
        .post('/modelos')
        .set('Authorization', `Bearer ${admin}`)
        .send({ baseId: 'piscina', nome: 'Piscina com validade', sigla: 'PISC' })
        .expect(201);
      expect(novo.body).toMatchObject({ id: 'piscina-com-validade', original: false, versao: 1 });
      expect(novo.body.conteudo).toEqual(piscina.conteudo);
      await http.post('/modelos').set('Authorization', `Bearer ${admin}`).send({ baseId: 'piscina', nome: 'piscina com VALIDADE', sigla: 'P' }).expect(409);

      const ruim = await http
        .put('/modelos/piscina-com-validade')
        .set('Authorization', `Bearer ${admin}`)
        .send({ conteudo: { ...piscina.conteudo, escopo: ['{{nao_existe}}'] } })
        .expect(400);
      expect(ruim.body.erros.join(' ')).toContain('{{nao_existe}}');

      const ok = await http
        .put('/modelos/piscina-com-validade')
        .set('Authorization', `Bearer ${admin}`)
        .send({ conteudo: { ...piscina.conteudo, caixa: { ...piscina.conteudo.caixa, validadeDias: 10 } } })
        .expect(200);
      expect(ok.body).toMatchObject({ id: 'piscina-com-validade', versao: 2 });
      const versoes = await http.get('/modelos/piscina-com-validade/versoes').set('Authorization', `Bearer ${admin}`).expect(200);
      expect(versoes.body.versoes.map((v: { versao: number; criadoPor: string | null }) => [v.versao, v.criadoPor])).toEqual([
        [2, '1'],
        [1, '1'],
      ]);
    });

    it('a carga devolve o texto original a modelo que ninguém editou, e não toca no editado', async () => {
      const servico = app.get(ModelosService);
      // Simula a transcrição antiga gravada pela carga num original.
      await prisma.modeloVersao.update({ where: { modeloId_versao: { modeloId: 'hidrante', versao: 1 } }, data: { conteudo: { titulo: 'texto antigo' } } });
      expect(await servico.carregarIniciais()).toBe(1);
      const h = await servico.atual('hidrante');
      expect(h.versao).toBe(2);
      expect(h.conteudo.titulo).toBe('PROPOSTA DE TESTES – DETECÇÃO DE VAZAMENTOS EM TUBULAÇÕES DE HIDRANTE');
      // Versão gravada por um administrador: a carga não mexe.
      await prisma.modeloVersao.update({ where: { modeloId_versao: { modeloId: 'hidrante', versao: 2 } }, data: { criadoPor: '1', conteudo: { titulo: 'editado' } } });
      expect(await servico.carregarIniciais()).toBe(0);
      await prisma.modeloVersao.update({ where: { modeloId_versao: { modeloId: 'hidrante', versao: 2 } }, data: { criadoPor: null } });
      await servico.carregarIniciais();
    });

    it('a Gestão exclui modelos (criados e originais): somem das listas e o original não volta na carga', async () => {
      const atendente = await entrar(app, kentro, '512');
      const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
      const ids = async (rota: string, token: string) =>
        (await http.get(rota).set('Authorization', `Bearer ${token}`).expect(200)).body.modelos.map((m: { id: string }) => m.id) as string[];

      await http.delete('/modelos/piscina-com-validade').set('Authorization', `Bearer ${atendente}`).expect(403);
      await http.delete('/modelos/piscina-com-validade').set('Authorization', `Bearer ${admin}`).expect(204);
      await http.delete('/modelos/piscina-com-validade').set('Authorization', `Bearer ${admin}`).expect(404);
      await http.put('/modelos/piscina-com-validade').set('Authorization', `Bearer ${admin}`).send({ ativo: true }).expect(404);
      expect(await ids('/modelos/todos', admin)).not.toContain('piscina-com-validade');

      await http.delete('/modelos/gas').set('Authorization', `Bearer ${admin}`).expect(204);
      expect(await app.get(ModelosService).carregarIniciais()).toBe(0);
      expect(await ids('/modelos', atendente)).not.toContain('gas');
      expect(await ids('/modelos/todos', admin)).not.toContain('gas');
      await http.post('/orcamentos/previa').set('Authorization', `Bearer ${atendente}`).send({ ...PEDIDO, modeloId: 'gas' }).expect(404);

      // O nome de um modelo excluído fica livre para um novo.
      const novo = await http
        .post('/modelos')
        .set('Authorization', `Bearer ${admin}`)
        .send({ baseId: 'piscina', nome: 'Piscina com validade', sigla: 'PISC' })
        .expect(201);
      expect(novo.body.id).toBe('piscina-com-validade-2');

      await prisma.modelo.update({ where: { id: 'gas' }, data: { excluidoEm: null, excluidoPor: null, ativo: true } });
    });
  });

  describe('orçamentos', () => {
    let token = '';
    beforeAll(async () => {
      token = await entrar(app, kentro, '512');
    });
    const comSessao = (r: request.Test) => r.set('Authorization', `Bearer ${token}`).set('X-Kentro-Usuario-Nome', encodeURIComponent('Vanessa Carotti'));

    it('prévia devolve o documento montado e os problemas, sem gravar', async () => {
      const r = await comSessao(http.post('/orcamentos/previa'))
        .send({ ...PEDIDO, campos: {} })
        .expect(200);
      expect(r.body.erros).toEqual(['Preencha "Ambiente do teste".']);
      expect(r.body.documento.numero).toBe(`${MES}-___`);
      expect(r.body.documento.assinatura).toEqual({
        nome: 'Vanessa Carotti',
        // E-mail e telefones do Word do modelo Infiltração; o nome é o de quem gerou.
        linhas: ['www.canuma.com.br', 'comercial1@canuma.com.br', '(11) 94373-7770 (19) 99830-1179', 'facebook.com/canumaagua'],
      });
      expect(await prisma.orcamento.count()).toBe(0);
    });

    it('recusa gerar com campos faltando, sem gastar número', async () => {
      const r = await comSessao(http.post('/orcamentos'))
        .send({ ...PEDIDO, cabecalho: { ...PEDIDO.cabecalho, documento: '' } })
        .expect(400);
      expect(r.body.erro.codigo).toBe('ORCAMENTO_INCOMPLETO');
      expect(r.body.erros).toEqual(['Preencha o CPF ou CNPJ.']);
      expect(await prisma.sequencia.count()).toBe(0);
    });

    it('gera em sequência, com PDF público pelo link e o registro completo', async () => {
      const [a, b] = await Promise.all([comSessao(http.post('/orcamentos')).send(PEDIDO).expect(201), comSessao(http.post('/orcamentos')).send(PEDIDO).expect(201)]);
      expect([a.body.numero, b.body.numero].sort()).toEqual([`${MES}-001`, `${MES}-002`]);
      expect(a.body).toMatchObject({ cliente: 'Cliente Teste', valorCentavos: 89000, oportunidadeId: 6805 });
      expect(a.body.mensagem).toContain('Caso aprove');
      expect(a.body.pdfUrl).toMatch(new RegExp(`^https://canuma-servico\\.kentro\\.teste/pdf/[A-Za-z0-9_-]+/Orcamento-Canuma-${a.body.numero}\\.pdf$`));

      const caminho = new URL(a.body.pdfUrl).pathname;
      const pdf = await http.get(caminho).buffer(true).parse((res, cb) => {
        const partes: Buffer[] = [];
        res.on('data', (p: Buffer) => partes.push(p));
        res.on('end', () => cb(null, Buffer.concat(partes)));
      });
      expect(pdf.status).toBe(200);
      expect(pdf.headers['content-type']).toBe('application/pdf');
      expect((pdf.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');

      // Token certo com outro número, ou token errado: 404.
      await http.get(caminho.replace(a.body.numero, b.body.numero)).expect(404);
      await http.get(`/pdf/${'a'.repeat(32)}/Orcamento-Canuma-${a.body.numero}.pdf`).expect(404);

      const salvo = await prisma.orcamento.findUniqueOrThrow({ where: { numero: a.body.numero } });
      expect(salvo).toMatchObject({ modeloId: 'infiltracao', modeloVersao: 1, atendenteId: '512', atendenteNome: 'Vanessa Carotti', chatId: 900, gravadoNoCrm: false });
    });

    it('marca o que a extensão gravou no CRM e o envio', async () => {
      const numero = `${MES}-001`;
      await comSessao(http.post(`/orcamentos/${numero}/crm`)).send({ gravado: true }).expect(204);
      await comSessao(http.post(`/orcamentos/${numero}/enviado`)).send({}).expect(204);
      await comSessao(http.post('/orcamentos/99-99-999/crm')).send({ gravado: true }).expect(404);
      const o = await prisma.orcamento.findUniqueOrThrow({ where: { numero } });
      expect(o.gravadoNoCrm).toBe(true);
      expect(o.enviadoEm).not.toBeNull();
    });

    it('a numeração só avança e a lista busca por cliente', async () => {
      const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
      const ajuste = await http.put('/orcamentos/numeracao').set('Authorization', `Bearer ${admin}`).send({ proximo: 50 }).expect(200);
      expect(ajuste.body).toMatchObject({ proximo: `${MES}-050`, ultimo: 49 });
      const volta = await http.put('/orcamentos/numeracao').set('Authorization', `Bearer ${admin}`).send({ proximo: 10 }).expect(200);
      expect(volta.body.proximo).toBe(`${MES}-050`);
      const c = await comSessao(http.post('/orcamentos')).send(PEDIDO).expect(201);
      expect(c.body.numero).toBe(`${MES}-050`);

      const lista = await http.get('/orcamentos?busca=cliente%20te').set('Authorization', `Bearer ${admin}`).expect(200);
      expect(lista.body.total).toBe(3);
      expect(lista.body.itens[0]).toMatchObject({ numero: `${MES}-050`, modelo: 'Infiltração', sigla: 'INF', atendente: 'Vanessa Carotti' });
    });
    it('os orçamentos ficam salvos no atendimento: lista pela conversa ou pela oportunidade, e o PDF baixa', async () => {
      const pelaConversa = await comSessao(http.get('/orcamentos/do-atendimento?chat=900')).expect(200);
      expect(pelaConversa.body.itens.length).toBeGreaterThan(0);
      const item = pelaConversa.body.itens[0];
      expect(item).toMatchObject({ sigla: expect.any(String), nomeArquivo: `Orcamento-Canuma-${item.numero}.pdf`, mensagem: expect.any(String) });
      const pelaOportunidade = await comSessao(http.get('/orcamentos/do-atendimento?oportunidades=6805,abc')).expect(200);
      expect(pelaOportunidade.body.itens.map((o: { numero: string }) => o.numero)).toContain(item.numero);
      expect((await comSessao(http.get('/orcamentos/do-atendimento?chat=1')).expect(200)).body.itens).toEqual([]);
      expect((await comSessao(http.get('/orcamentos/do-atendimento')).expect(200)).body.itens).toEqual([]);
      await http.get('/orcamentos/do-atendimento?chat=900').expect(401);

      const caminho = new URL(item.pdfUrl).pathname;
      expect((await http.get(caminho).expect(200)).headers['content-disposition']).toMatch(/^inline/);
      expect((await http.get(`${caminho}?baixar=1`).expect(200)).headers['content-disposition']).toMatch(/^attachment/);
      expect((await http.get(caminho).expect(200)).headers['access-control-allow-origin']).toBe('*');

      // Visualizador (PDF.js) para abrir de dentro da Kentro, onde o visualizador do Chrome é bloqueado.
      expect(item.verUrl).toBe(item.pdfUrl.replace('/pdf/', '/ver/'));
      const ver = await http.get(new URL(item.verUrl).pathname).expect(200);
      expect(ver.headers['content-type']).toMatch(/text\/html/);
      expect(ver.text).toContain(`Orçamento ${item.numero}`);
      expect(ver.text).toContain(item.pdfUrl);
      await http.get(new URL(item.verUrl).pathname.replace(item.numero, '99-99-999')).expect(404);
      await http.get('/ver/curto/Orcamento-Canuma-26-11-001.pdf').expect(404);
    });
  });

  describe('gestão', () => {
    it('calcula as métricas pelo MCP da instância e usa o cache', async () => {
      const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
      const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
      const url = `/gestao/metricas?inicio=${hoje.slice(0, 8)}01&fim=${hoje}&funil=todos`;
      const r = await http.get(url).set('Authorization', `Bearer ${admin}`).expect(200);
      expect(r.body.crm).toBe(true);
      expect(r.body.cartoes).toMatchObject({ leads: 2, descartados: 1, abertos: 1, perdidos: 1, orcamentos: 3, valorOrcadoCentavos: 267000 });
      expect(r.body.responsaveis[0]).toMatchObject({ nome: 'Valéria Teodoro', leads: 2 });
      // Uma chamada por funil (5) na primeira vez; a segunda vem do cache.
      const antes = kentro.chamadasMcp.filter((c) => c.nome === 'opportunities_list').length;
      expect(antes).toBe(5);
      await http.get(url).set('Authorization', `Bearer ${admin}`).expect(200);
      expect(kentro.chamadasMcp.filter((c) => c.nome === 'opportunities_list').length).toBe(antes);
    });

    it('lista as paradas pelo tempo na etapa e grava a linha de base', async () => {
      const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
      const p = await http.get('/gestao/paradas?funil=1').set('Authorization', `Bearer ${admin}`).expect(200);
      expect(p.body.itens).toEqual([expect.objectContaining({ id: 1, dias: 10, etapa: 'Qualificação › Proposta 1', responsavel: 'Valéria Teodoro' })]);

      const lb = await http.post('/gestao/linha-base').set('Authorization', `Bearer ${admin}`).send({ inicio: '2026-08-01', fim: '2026-10-31' }).expect(201);
      expect(lb.body.linhaBase).toMatchObject({ inicio: '2026-08-01', fim: '2026-10-31', cartoes: expect.any(Object), funil: expect.any(Array) });
      const lido = await http.get('/gestao/linha-base').set('Authorization', `Bearer ${admin}`).expect(200);
      expect(lido.body.linhaBase.id).toBe(lb.body.linhaBase.id);
    });

    it('sem a chave do MCP, mostra só os orçamentos', async () => {
      const outra = await criarAppDeTeste(
        { kentro: { dominio: DOMINIO, instalacoes: [{ id: INSTALACAO_GES, tokenCanal: 't', papel: 'admin' }], mcpUrl: `https://${DOMINIO}/mcp`, mcpChave: '' } },
        { fetch: kentro.fetch },
      );
      try {
        const admin = await entrar(outra, kentro, '1', INSTALACAO_GES);
        const r = await request(outra.getHttpServer()).get('/gestao/metricas?inicio=2026-01-01&fim=2026-12-31').set('Authorization', `Bearer ${admin}`).expect(200);
        expect(r.body).toMatchObject({ crm: false, cartoes: { leads: 0, orcamentos: 3 } });
      } finally {
        await outra.close();
      }
    });
  });

  it('a Gestão exclui um orçamento: o link do PDF para de abrir e o número não volta', async () => {
    const atendente = await entrar(app, kentro, '512');
    const admin = await entrar(app, kentro, '1', INSTALACAO_GES);
    const numero = `${MES}-002`;
    const antes = await prisma.orcamento.findUniqueOrThrow({ where: { numero }, select: { tokenPdf: true } });

    await http.delete(`/orcamentos/${numero}`).set('Authorization', `Bearer ${atendente}`).expect(403);
    await http.delete(`/orcamentos/${numero}`).set('Authorization', `Bearer ${admin}`).expect(204);
    await http.delete(`/orcamentos/${numero}`).set('Authorization', `Bearer ${admin}`).expect(404);
    await http.get(`/pdf/${antes.tokenPdf}/Orcamento-Canuma-${numero}.pdf`).expect(404);

    const n = await http.get('/orcamentos/numeracao').set('Authorization', `Bearer ${admin}`).expect(200);
    expect(n.body.proximo).toBe(`${MES}-051`);
  });

  it('serve as extensões com CORS e troca o endereço no manifest', async () => {
    const r = await http.get('/extensao/orcamentos/manifest.json').expect(200);
    expect(r.headers['access-control-allow-origin']).toBe('*');
    expect(r.body.config[0].default).toBe('https://canuma-servico.kentro.teste');
    await http.get('/extensao/outra/manifest.json').expect(404);
    await http.get('/saude').expect(200);
  });

  it('canal fora do ar: o desafio responde 503 com mensagem amigável', async () => {
    const fora = kentroFalsa({ canalFora: true });
    const outra = await criarAppDeTeste({}, { fetch: fora.fetch });
    try {
      const r = await request(outra.getHttpServer())
        .post('/auth/desafio')
        .send({ userId: 777, installId: 31, instanceDomain: DOMINIO, clientNonceHash: 'b'.repeat(64) })
        .expect(503);
      expect(r.body.erro.mensagem).toContain('Tente de novo');
    } finally {
      await outra.close();
    }
  });
});
