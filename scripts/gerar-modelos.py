# Gera api/src/modelos/modelos-iniciais.ts a partir do texto extraído dos .docx (segmentos.json).
# O texto vai LITERAL: as únicas trocas são os valores que viram campo ({{chave}}), cujo valor inicial é o original,
# e as marcações de lista ("## " subtítulo, "> " parágrafo, "- " subitem), que não mudam palavra nenhuma.
# Uso: python scripts/gerar-modelos.py <segmentos.json>
import json, re, sys
from pathlib import Path

seg = json.load(open(sys.argv[1], encoding='utf-8'))
raiz = Path(__file__).resolve().parent.parent

TEL_A = '(11) 94373-7770 (19) 99830-1179'
TEL_B = '(11) 5183-9800 (19) 3318-1624'
C1, C3 = 'comercial1@canuma.com.br', 'comercial3@canuma.com.br'

def cab(*ch):
    return list(ch)

# Cada modelo: arquivo, metadados, cabeçalho (ordem do Word), caixa (ordem do Word), assinatura e trocas.
MODELOS = [
    dict(id='consumo-alto-residencial', sigla='C ALT', nome='Conta Alta — Residencial', arq='1. Consumo Alto Residencial', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'acompanhamento', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='Pagamento via Boleto bancário com vencimento em 3 dias após a realização do trabalho.', validadeDias=10,
                    horario='Segunda a sexta em horário comercial (8:00 às 18:00)', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_A)),
    dict(id='consumo-alto-residencial-curto', sigla='C ALT', nome='Conta Alta — Residencial (sem apresentação do programa)', arq='Consumo alto residêncial', inst=None,
         cab=cab('cliente', 'documento', 'contato', 'acompanhamento', 'endereco', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='Pagamento via Boleto bancário com vencimento em 3 dias após a realização do trabalho.', validadeDias=10,
                    horario='Segunda a sábado em horário comercial (9:00 às 17:00)', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_A)),
    dict(id='consumo-alto-comercial', sigla='C ALT', nome='Conta Alta — Comercial', arq='2. Consumo Alto Comercial', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'acompanhamento', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='Boleto Bancário a combinar.', validadeDias=10,
                    horario='Segunda a sábado em horário comercial (9:00 às 17:00)', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_A)),
    dict(id='consumo-alto-apartamento', sigla='C ALT', nome='Conta Alta — Apartamento / Conjunto', arq='10. Consumo Alto em Apartamento_Conjunto', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefoneEmail', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='PIX ou depósito bancário ao final dos testes.', validadeDias=10,
                    horario='Segunda a sábado em horário comercial (9:00 às 17:00)', ordem=['valor', 'pagamento', 'horario', 'validade']),
         ass=dict(email=C1, telefones=TEL_B)),
    dict(id='deteccao-area-comum', sigla='C ALT', nome='Conta Alta — Área comum de condomínio', arq='23. Detecção Área comum', inst='gestao_online',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='Pagamento via boleto bancário.', validadeDias=None,
                    horario='Execução Proposta válida em horário comercial (9 às 17:30 horas).', ordem=['valor', 'pagamento', 'horario']),
         ass=dict(email=C3, telefones=TEL_B)),
    dict(id='infiltracao', sigla='INF', nome='Infiltração', arq='7. Infiltração', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'acompanhamento', 'orcamento'),
         caixa=dict(rotuloValor='Valor', pagamento='Boleto com vencimento em 3 dias após a realização do trabalho.', validadeDias=10,
                    horario='Segunda a sexta em horário comercial (8:00 às 18:00)', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_A),
         campos=[dict(chave='ambiente', rotulo='Ambiente do teste', tipo='texto', obrigatorio=True, padrao='Banheiro',
                      ajuda='Local detalhado da detecção. Ex.: banheiro da suíte, apto 21, 2º andar.')],
         marcas={'escopo': {'O que é obrigatório para os testes:': '## ', 'O que não fazemos:': '## '}},
         trocas={'termos': [('AMBIENTE DO TESTE: Banheiro', '## AMBIENTE DO TESTE: {{ambiente}}')]}),
    dict(id='infiltracao-noturno', sigla='INF', nome='Infiltração — Noturno', arq='21. Infiltração Noturno', inst=None,
         cab=cab('cliente', 'endereco', 'contato', 'email', 'documento', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', complementoValor='{{descricao_valor}}', pagamento='boleto bancário com vencimento em 1 dia após a execução do trabalho.',
                    validadeDias=15, horario='', ordem=['valor', 'pagamento', 'validade']),
         ass=dict(email=C3, telefones=TEL_B),
         campos=[dict(chave='ambiente', rotulo='Ambiente de testes', tipo='texto', obrigatorio=True, ajuda='Ex.: 2 vestiários da quadra.'),
                 dict(chave='descricao_valor', rotulo='Texto ao lado do valor', tipo='texto', ajuda='Ex.: valor para testes nos 2 vestiários.')],
         marcas={'escopo': {'O que é obrigatório para os testes:': '## ', 'O que não fazemos:': '## '}},
         trocas={'escopo': [('Ambiente de testes: 2 vestiários da quadra,', '> Ambiente de testes: {{ambiente}},')]}),
    dict(id='piscina', sigla='PISC', nome='Piscina', arq='6. Piscina', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='Boleto Bancário a combinar.', validadeDias=None,
                    horario='Segunda a sábado em horário comercial (9:00 às 17:00)', ordem=['valor', 'pagamento', 'horario']),
         ass=dict(email=C1, telefones=TEL_A),
         marcas={'escopo': {'qualquer pessoa': '- ', 'a piscina esteja': '- ', 'a água da piscina': '- ', 'não haja animais': '- ', 'que não haja larvas': '- '}}),
    dict(id='gas', sigla='GÁS', nome='Vazamento de Gás', arq='8. Detecção de Gás', inst=None,
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'orcamento'),
         rotulos=dict(documento='CNPJ', endereco='Endereço da obra'),
         caixa=dict(rotuloValor='Taxa:', pagamento='boleto bancário à combinar.', validadeDias=10,
                    horario='Segunda a sexta em horário comercial (8:00 às 18:00)', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_B),
         campos=[dict(chave='dias_previstos', rotulo='Dias de serviço previstos', tipo='texto', obrigatorio=True, padrao='dois dias')],
         trocas={'escopo': [('Estamos prevendo dois dias de serviços', 'Estamos prevendo {{dias_previstos}} de serviços')]}),
    dict(id='teste-preventivo', sigla='PREV', nome='Teste Preventivo Residencial', arq='14.Teste Preventivo Residencial', inst=None,
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefoneEmail', 'orcamento'),
         caixa=dict(rotuloValor='Valor dos testes:', extras=['Valor da ART: R$ {{valor_art}}'],
                    pagamento='7 dias boleto após a execução do serviço. Pagamento ao final do primeiro dia de testes', validadeDias=10,
                    horario='Durante a semana em horário comercial', ordem=['valor', 'extras', 'horario', 'pagamento', 'validade']),
         ass=dict(email=C1, telefones=TEL_A),
         campos=[dict(chave='pavimentos', rotulo='Pavimentos a serem testados', tipo='linhas', obrigatorio=True, padrao='Subsolo\nTérreo\nAnexo\nPrimeiro Pavimento', ajuda='Um pavimento por linha.'),
                 dict(chave='valor_art', rotulo='Valor da ART (R$)', tipo='moeda', obrigatorio=True),
                 dict(chave='taxa_retorno', rotulo='Taxa de retorno por período (R$)', tipo='moeda', obrigatorio=True, padrao='450,00')],
         marcas={'escopo': {'Pavimentos a serem testados': '## '}},
         trocas={'escopo': [('R$ 450,00 reais', 'R$ {{taxa_retorno}} reais')]},
         lista=('pavimentos', ['Subsolo', 'Térreo', 'Anexo', 'Primeiro Pavimento'])),
    dict(id='diagnostico-condominio', sigla='DIAG', nome='Diagnóstico — Condomínio vertical', arq='4. Diagnóstico Cond. Verticais', inst='gestao',
         cab=cab('cliente', 'endereco', 'contato', 'acompanhamento', 'email', 'documento', 'orcamento'),
         caixa=dict(rotuloValor='Valor:', pagamento='boleto bancário a combinar', validadeDias=None,
                    horario='Segunda a sábado em horário comercial (9:00 às 17:00)', ordem=['valor', 'pagamento', 'horario']),
         ass=dict(email=C1, telefones=TEL_A),
         campos=[dict(chave='torres', rotulo='Quantidade de torres', tipo='numero', obrigatorio=True),
                 dict(chave='andares', rotulo='Quantidade de andares', tipo='numero', obrigatorio=True),
                 dict(chave='coberturas', rotulo='Quantidade de coberturas', tipo='numero', obrigatorio=True),
                 dict(chave='aptos_por_andar', rotulo='Apartamentos por andar', tipo='numero', obrigatorio=True),
                 dict(chave='banheiros_por_apto', rotulo='Banheiros por apartamento', tipo='numero', obrigatorio=True),
                 dict(chave='banheiros_area_comum', rotulo='Banheiros na área comum', tipo='numero', obrigatorio=True),
                 dict(chave='total_banheiros', rotulo='Total de banheiros', tipo='numero', obrigatorio=False, ajuda='A tela calcula sozinha; confira.'),
                 dict(chave='taxa_minima_retorno', rotulo='Taxa mínima de retorno (R$)', tipo='moeda', obrigatorio=True, padrao='830,00')],
         marcas={'escopo': {'Dados do edifício:': '## '}},
         trocas={'escopo': [('Quantidade de Torres: 1', 'Quantidade de Torres: {{torres}}'), ('Quantidade de andares: 8', 'Quantidade de andares: {{andares}}'),
                            ('Quantidade de coberturas: 0', 'Quantidade de coberturas: {{coberturas}}'),
                            ('Quantidade de apartamentos por andar: 2', 'Quantidade de apartamentos por andar: {{aptos_por_andar}}'),
                            ('Quantidade de banheiros por apartamento: 1', 'Quantidade de banheiros por apartamento: {{banheiros_por_apto}}'),
                            ('Quantidade de banheiros na área comum: 1', 'Quantidade de banheiros na área comum: {{banheiros_area_comum}}'),
                            ('Total de banheiros:', 'Total de banheiros: {{total_banheiros}}')],
                 'termos': [('R$ 830,00', 'R$ {{taxa_minima_retorno}}')]}),
    dict(id='diagnostico-comercial', sigla='DIAG', nome='Diagnóstico — Comercial / Industrial', arq='5. Diagnóstico Comercial - Industrial', inst='programa',
         cab=cab('cliente', 'endereco', 'contato', 'email', 'documento', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='boleto bancário com vencimento em 1 dia após a realização do trabalho.', validadeDias=10,
                    horario='Segunda a sábado em horário comercial', ordem=['valor', 'pagamento', 'validade', 'horario']),
         ass=dict(email=C1, telefones=TEL_B),
         campos=[dict(chave='taxa_integracao', rotulo='Taxa de deslocamento por integração (R$)', tipo='moeda', obrigatorio=True, padrao='650,00')],
         trocas={'escopo': [('R$ 650,00', 'R$ {{taxa_integracao}}')]}),
    dict(id='hidrante', sigla='HID', nome='Hidrante', arq='9. Hidrante', inst='programa',
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'telefone', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa:', pagamento='boleto bancário para 7 dias após execução.', validadeDias=None,
                    horario='(Serviço a ser realizado aos domingos)', ordem=['valor', 'horario', 'pagamento']),
         ass=dict(email=C1, telefones=TEL_B)),
    dict(id='tempo-trabalho-infiltracao', sigla='D TRAB', nome='Tempo de Trabalho — Infiltração', arq='20. Tempo de Trabalho - Infiltração', inst=None,
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'email', 'orcamento'),
         caixa=dict(rotuloValor='Taxa por dia de trabalho:', pagamento='boleto bancário com vencimento em 7 dias após a detecção.', validadeDias=10,
                    horario='', ordem=['valor', 'pagamento', 'validade']),
         ass=dict(email=C3, telefones=TEL_B),
         marcas={'escopo': {'Visando atender': '> ', 'Contratando esse serviço': '> ', 'Porém, como não é possível': '> '}}),
    dict(id='tempo-trabalho-consumo', sigla='D TRAB', nome='Tempo de Trabalho — Consumo', arq='20.1 Tempo de Trabalho - Consumo', inst=None,
         cab=cab('cliente', 'documento', 'endereco', 'contato', 'email', 'orcamento'),
         intro=['Visando atender os clientes que têm problemas de vazamentos em tubulações de água que estão enterradas, mas que não são disponibilizadas plantas hidráulicas e que também não exista um plano de manutenção periódica dos equipamentos, criamos esse modelo de trabalho, por entender que é mais justo, tanto para o cliente como para a empresa'],
         caixa=dict(rotuloValor='Taxa por dia de trabalho:', pagamento='boleto bancário a combinar.', validadeDias=10,
                    horario='', ordem=['valor', 'pagamento', 'validade']),
         ass=dict(email=C3, telefones=TEL_B),
         marcas={'escopo': {'Contratando esse serviço': '> ', 'Porém, como não é possível': '> '}}),
]

ENCERRAMENTO = 'A Canumã agradece o contato'

def aplicar(m, secao, linhas):
    saida = []
    marcas = m.get('marcas', {}).get(secao, {})
    trocas = m.get('trocas', {}).get(secao, [])
    lista = m.get('lista')
    usadas = set()
    for linha in linhas:
        if lista and secao == 'escopo' and linha in lista[1]:
            if lista[0] not in usadas:
                saida.append('{{%s}}' % lista[0]); usadas.add(lista[0])
            continue
        novo = linha
        for de, para in trocas:
            if de in novo:
                novo = novo.replace(de, para); usadas.add(de)
        if not novo.startswith(('## ', '> ', '- ')):
            for prefixo, marca in marcas.items():
                if novo.startswith(prefixo):
                    novo = marca + novo; usadas.add(prefixo); break
        saida.append(novo)
    for de, _ in trocas:
        if de not in usadas: raise SystemExit(f'{m["id"]}: troca não aplicada em {secao}: {de!r}')
    for prefixo in marcas:
        if prefixo not in usadas: raise SystemExit(f'{m["id"]}: marca não aplicada em {secao}: {prefixo!r}')
    return saida

def separar_encerramento(termos):
    """O último parágrafo ("A Canumã agradece…") é o encerramento do modelo; às vezes veio grudado no anterior."""
    termos = list(termos)
    ultimo = termos.pop()
    if not ultimo.startswith(ENCERRAMENTO):
        i = ultimo.index(ENCERRAMENTO)
        termos.append(ultimo[:i].rstrip()); ultimo = ultimo[i:]
    elif termos and ENCERRAMENTO in termos[-1]:
        raise SystemExit('encerramento duplicado')
    ultimo = re.sub(r'\s*Atenciosamente,?\s*$', '', ultimo).strip()
    return termos, ultimo

modelos = []
for m in MODELOS:
    o = seg[m['arq']]
    titulo_termos, termos = o['tituloTermos'], o['termos']
    if termos and termos[0] == 'DOS TESTES':  # o título quebrou em duas linhas no Word
        titulo_termos, termos = f'{titulo_termos} DOS TESTES', termos[1:]
    termos, encerramento = separar_encerramento(termos)
    conteudo = {
        'titulo': o['titulo'],
        'institucional': m['inst'],
        'cabecalho': m['cab'],
        **({'rotulos': m['rotulos']} if m.get('rotulos') else {}),
        **({'introducao': m['intro']} if m.get('intro') else {}),
        'escopo': aplicar(m, 'escopo', o['escopo']),
        'campos': m.get('campos', []),
        'caixa': m['caixa'],
        'observacoes': [('> ' + t) for t in aplicar(m, 'observacoes', o['obs'])],
        'tituloTermos': titulo_termos,
        'termos': aplicar(m, 'termos', termos),
        'encerramento': encerramento,
        'assinatura': m['ass'],
    }
    modelos.append({'id': m['id'], 'sigla': m['sigla'], 'nome': m['nome'], 'tipo': 'orcamento', 'conteudo': conteudo})

ts = ['// GERADO por scripts/gerar-modelos.py a partir dos .docx de modelos-orcamento/ (26/11/2026). Não edite à mão.',
      '// Texto LITERAL dos modelos da Canumã: só os valores que viram campo trocaram por {{chave}} (valor inicial = o original).',
      '// Mudança de texto é decisão da Canumã: ela cria um modelo novo (ou uma versão nova) pela extensão de Gestão.',
      "import { ModeloInicial } from './tipos';", '',
      'export const MODELOS_INICIAIS: ModeloInicial[] = ' + json.dumps(modelos, ensure_ascii=False, indent=2) + ';', '']
(raiz / 'api' / 'src' / 'modelos' / 'modelos-iniciais.ts').write_text('\n'.join(ts), encoding='utf-8')
print(f'{len(modelos)} modelos gerados.')
