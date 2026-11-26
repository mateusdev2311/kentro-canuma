import { TERMOS_GAS, TERMOS_PADRAO, TITULO_TERMOS } from './textos';
import { ModeloInicial } from './tipos';

// Carga inicial: os 14 modelos de modelos-orcamento/*.docx (26/11/2026), sem dados de clientes.
// Depois da primeira subida, os textos são editados pela extensão de Gestão (aba Modelos), com versão.
// O "Consumo alto residêncial.docx" é um orçamento preenchido do modelo 1 e não entrou.

const CONSUMO_ALTO_RESIDENCIAL: ModeloInicial = {
  id: 'consumo-alto-residencial',
  sigla: 'C ALT',
  nome: 'Conta Alta — Residencial',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS QUE CAUSAM EXCESSO DE CONSUMO DE ÁGUA',
    institucional: 'programa',
    escopo: [
      'Testar eletronicamente a linha de água da rua, do registro junto ao hidrômetro, até os pontos de consumo, tais como, caixas d’água, registro de piscina etc.',
      'Testar eletronicamente tubulações de água das caixas enterradas, se houver.',
      'Monitoramento do nível de água das caixas, para verificar se há perdas de água nos ramais abastecidos pelas caixas.',
      'Verificação com aparelho eletrônico de todos os pontos de consumo, tais como pias, chuveiros, válvulas, caixas acopladas, com a finalidade de se localizar vazamentos responsáveis por excesso de consumo.',
      'Fazer orçamento de reparo.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Pagamento via Boleto bancário com vencimento em 3 dias após a realização do trabalho.',
      validadeDias: 10,
      horario: 'Segunda a sexta em horário comercial (8:00 às 18:00)',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const CONSUMO_ALTO_COMERCIAL: ModeloInicial = {
  id: 'consumo-alto-comercial',
  sigla: 'C ALT',
  nome: 'Conta Alta — Comercial',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS DE CONSUMO ALTO DE ÁGUA',
    institucional: 'programa',
    escopo: [
      'Testar eletronicamente a linha de água da rua, do registro junto ao hidrômetro, até os pontos de consumo, tais como, caixas d’água, torneiras etc.',
      'Testar eletronicamente a tubulação de hidrante (se houver) do registro de saída da caixa até os pontos da rede.',
      'Testar eletronicamente tubulações de água das caixas enterradas, se houver.',
      'Monitoramento do nível de água das caixas, para verificar se há perdas de água nos ramais abastecidos pelas caixas.',
      'Verificação com aparelho eletrônico de todos os pontos de consumo, tais como pias, chuveiros, válvulas, caixas acopladas, com a finalidade de se localizar vazamentos responsáveis por excesso de consumo.',
      'Fazer orçamento de reparo.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Boleto Bancário a combinar.',
      validadeDias: 10,
      horario: 'Segunda a sábado em horário comercial (9:00 às 17:00)',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const CONSUMO_ALTO_APARTAMENTO: ModeloInicial = {
  id: 'consumo-alto-apartamento',
  sigla: 'C ALT',
  nome: 'Conta Alta — Apartamento / Conjunto',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS DE CONSUMO ALTO DE ÁGUA EM APARTAMENTO',
    institucional: 'programa',
    escopo: [
      'Testar eletronicamente a tubulação de água do apartamento, desde o registro junto ao hidrômetro, até os pontos de consumo em banheiros, cozinha e lavanderia.',
      'Os testes têm por objetivo verificar se há vazamentos e em caso positivo localizá-los;',
      'Verificação com aparelho eletrônico de todos os pontos de consumo, tais como pias, chuveiros, válvulas, caixas acopladas, com a finalidade de se localizar vazamentos responsáveis por excesso de consumo.',
      'Inspeção e análise de pontos hidráulicos que estão consumindo água acima dos parâmetros estabelecidos;',
      'Fazer orçamento de reparo.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'PIX ou depósito bancário ao final dos testes.',
      validadeDias: 10,
      horario: 'Segunda a sábado em horário comercial (9:00 às 17:00)',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const AREA_COMUM: ModeloInicial = {
  id: 'deteccao-area-comum',
  sigla: 'C ALT',
  nome: 'Conta Alta — Área comum de condomínio',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS DE CONSUMO ALTO DE ÁGUA',
    institucional: 'gestao',
    escopo: [
      'Testar eletronicamente a linha de água da rua, do registro junto ao hidrômetro, até os pontos abastecidos, tais como, áreas de recreação, torneiras de lavagem, registro de piscina etc. e registros de fechamento de cada torre.',
      'Verificação com aparelho eletrônico de todos os pontos de consumo da área comum do condomínio, tais como pias, chuveiros, válvulas, caixas acopladas, com a finalidade de se localizar vazamentos responsáveis por excesso de consumo.',
      'Propomos testar eletronicamente a rede de hidrante, desde o registro junto a bomba e/ou registro de saída da caixa, até os pontos da rede para verificar se há vazamentos e em caso positivo localizá-los.',
      'Os testes serão realizados com ar comprimido e água simultaneamente para que possamos tornar o som do vazamento audível.',
      'Para os serviços de detecção do vazamento, serão usados equipamentos eletrônicos chamados geofones. Equipamentos que amplificam o som do vazamento e faz com que os técnicos tenham capacidade de localizar o ponto exato do vazamento.',
      'Para execução dos testes, necessitamos uma pessoa da manutenção, que tenha conhecimento sobre a rede, sobre o sistema de bombas, que nos acompanhe durante todo serviço, a Canumã não se responsabiliza por manobras na rede ou funcionamento de equipamentos.',
      'Fazer orçamento de reparo.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Pagamento via boleto bancário.',
      validadeDias: null,
      horario: 'Execução Proposta válida em horário comercial (9 às 17:30 horas).',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const INFILTRACAO: ModeloInicial = {
  id: 'infiltracao',
  sigla: 'INF',
  nome: 'Infiltração',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – DETECÇÃO DE VAZAMENTOS QUE CAUSAM INFILTRAÇÃO',
    institucional: 'programa',
    escopo: [
      '## Ambiente do teste: {{ambiente}}',
      'Testes nas tubulações de água quente e fria do ambiente, desde os registros gerais dentro do próprio ambiente, até os pontos de consumo para verificar se há vazamentos, e em caso positivo localizá-los;',
      'Testes nos ramais de esgoto (ralos, pia, box, vaso sanitário etc.), até a descida da coluna, para verificar se há vazamentos e em caso positivo localizá-los.',
      'Espelho d’água nos boxes de banheiros para verificar pontos falhos que podem gerar infiltração.',
      'Banheiros próximos possuem a mesma tubulação, para tanto precisaremos fazer o teste nos dois banheiros, garantindo efetividade nos trabalhos executados.',
      'O mesmo acontece em casos de Cozinhas e lavanderias, em algumas situações utilizam a mesma tubulação. Logo torna-se imprescindível testar as duas áreas.',
      '## O que é obrigatório para os testes:',
      'Por estarem na mesma laje, testar todos os ambientes que estão no raio do ponto de vazamento, ou seja, banheiros parede com parede, banheiros paredes com cozinha, cozinha parede com lavanderia, banheiros de um apartamento parede com banheiros de outros apartamentos etc.;',
      'A retirada dos vasos sanitários e dos chuveiros dos banheiros envolvidos;',
      '## O que não fazemos:',
      'Testes em colunas;',
      'Testes em ralos de lajes expostas, sacadas, telhados;',
      'Testes em impermeabilização de lajes, floreiras, telhados;',
    ],
    campos: [
      {
        chave: 'ambiente',
        rotulo: 'Ambiente do teste',
        tipo: 'texto',
        obrigatorio: true,
        padrao: 'Banheiro',
        ajuda: 'Local detalhado da detecção. Ex.: banheiro da suíte, apto 21, 2º andar.',
      },
    ],
    caixa: {
      rotuloValor: 'Valor',
      pagamento: 'Boleto com vencimento em 3 dias após a realização do trabalho.',
      validadeDias: 10,
      horario: 'Segunda a sexta em horário comercial (8:00 às 18:00)',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const INFILTRACAO_NOTURNO: ModeloInicial = {
  id: 'infiltracao-noturno',
  sigla: 'INF',
  nome: 'Infiltração — Noturno',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – DETECÇÃO DE VAZAMENTOS QUE CAUSAM INFILTRAÇÃO',
    institucional: null,
    escopo: [
      '## Ambiente de testes: {{ambiente}}, caso haja mais áreas interligadas o valor será alterado.',
      'Testes nas tubulações de água quente e fria do ambiente, desde os registros gerais dentro do próprio ambiente, até os pontos de consumo para verificar se há vazamentos, e em caso positivo localizá-los;',
      'Testes nos ramais de esgoto (ralos, pia, box, vaso sanitário, etc.), até a descida da coluna, para verificar se há vazamentos e em caso positivo localizá-los;',
      'Vídeo inspeção nas tubulações de 4 polegadas, para constatar possíveis vazamentos e entupimentos;',
      '## O que é obrigatório para os testes:',
      'Para a realização dos testes, é necessário que as tubulações estejam desobstruídas, ou seja, não podem estar entupidas;',
      'O ambiente de testes não pode estar em uso durante o período de testes;',
      '## O que não fazemos:',
      'Testes em colunas;',
      'Testes em ralos de lajes expostas, sacadas, telhados;',
      'Testes em impermeabilização de lajes, floreiras, telhados;',
    ],
    campos: [
      { chave: 'ambiente', rotulo: 'Ambiente de testes', tipo: 'texto', obrigatorio: true, ajuda: 'Ex.: 2 vestiários da quadra.' },
      { chave: 'descricao_valor', rotulo: 'Complemento do valor', tipo: 'texto', ajuda: 'Aparece ao lado do valor. Ex.: valor para testes nos 2 vestiários.' },
    ],
    caixa: {
      rotuloValor: 'Taxa',
      complementoValor: '{{descricao_valor}}',
      pagamento: 'Boleto bancário com vencimento em 1 dia após a execução do trabalho.',
      validadeDias: 15,
      horario: '',
    },
    observacoes: [
      '> Caso os testes em alguma tubulação não sejam conclusivos por problemas de manutenção de equipamentos (registros, etc.), sujeira ou detritos impedindo a instalação dos equipamentos e/ou falta de acesso ao sistema (ralos lacrados, grelhas, etc.) o valor será devido e o faturamento total será enviado.',
    ],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const PISCINA: ModeloInicial = {
  id: 'piscina',
  sigla: 'PISC',
  nome: 'Piscina',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTOS EM TUBULAÇÕES DE PISCINA',
    institucional: 'programa',
    escopo: [
      'Propomos testar as tubulações de retorno, aspiração, skimmer e ralo de fundo, desde os dispositivos dentro da piscina, até os registros na casa de máquinas para verificar se há vazamentos e em caso positivo localizá-los;',
      'Caso haja alguma outra tubulação na piscina, é necessário que tenhamos acesso direto do equipamento à tubulação (sem grelhas, espelhos, ferros etc.) para que possamos realizar os testes; em algumas situações não é possível testar a tubulação de hidromassagem, justamente por falta de acesso direto à tubulação;',
      'Para a realização dos testes nas tubulações da piscina, ela obrigatoriamente tem que estar limpa se estiver cheia. Por limpa entende-se que:',
      '- qualquer pessoa possa entrar sem correr riscos de saúde;',
      '- a piscina esteja tratada conforme norma, com cloro todas as semanas;',
      '- a água da piscina não esteja verde nem turva;',
      '- não haja animais mortos dentro da piscina;',
      '- que não haja larvas de insetos dentro da piscina.',
      'Caso não seja possível que nossos técnicos entrem na piscina porque ela está suja, sem condições de uso, para retornar e finalizar os testes, será cobrada taxa igual ao valor da detecção.',
      'Só é possível realizar testes nas tubulações se tivermos acesso direto a elas – sem nenhum tipo de acabamento, espelho. Sendo assim, caso não seja possível testar uma ou mais tubulações, a taxa de serviço será cobrada integralmente.',
      'Não realizamos teste estrutural na piscina, conduítes de elétrica e luminárias, também não testamos piscinas de fibra da fabricante IGUI.',
      'Se for necessário retorno para a realização de novos testes pelo motivo mencionado acima, será cobrado o valor de 50% pelos novos testes.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Boleto Bancário a combinar.',
      validadeDias: null,
      horario: 'Segunda a sábado em horário comercial (9:00 às 17:00)',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const GAS: ModeloInicial = {
  id: 'gas',
  sigla: 'GÁS',
  nome: 'Vazamento de Gás',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DETECÇÃO DE VAZAMENTO DE GÁS',
    institucional: null,
    rotulos: { documento: 'CNPJ', endereco: 'Endereço da obra' },
    escopo: [
      'Propomos realizar testes na tubulação de gás de abastecimento dos apartamentos, desde o registro principal, até os registros de entrada de cada apartamento;',
      'Propomos testar a tubulação de gás, desde o ponto de medição (localizado internamente ao apartamento ou registro de fechamento individual do apartamento) até os pontos de consumo para verificar se há vazamentos e em caso positivo localizá-los.',
      'Os testes serão realizados com ar comprimido para que possamos tornar o som do vazamento audível.',
      'Para os serviços de detecção do vazamento, serão usados equipamentos eletrônicos chamados geofones. Equipamentos que amplificam o som do vazamento e faz com que os técnicos tenham capacidade de localizar o ponto exato do vazamento.',
      'Estamos prevendo {{dias_previstos}} dia(s) de serviço para a realização dos testes.',
    ],
    campos: [{ chave: 'dias_previstos', rotulo: 'Dias de serviço previstos', tipo: 'numero', obrigatorio: true, padrao: '2' }],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Boleto bancário a combinar.',
      validadeDias: 10,
      horario: 'Segunda a sexta em horário comercial (8:00 às 18:00)',
    },
    observacoes: [
      '> Os testes têm por objetivo a localização de vazamentos, porém caso não seja possível localizar o(s) vazamento(s) e/ou sejam necessários mais dias para finalização dos testes, o valor será cobrado integralmente e o cliente pode optar ou não em renovar esse orçamento.',
    ],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_GAS,
  },
};

const TESTE_PREVENTIVO: ModeloInicial = {
  id: 'teste-preventivo',
  sigla: 'PREV',
  nome: 'Teste Preventivo Residencial',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – TESTES DE ESTANQUEIDADE EM TUBULAÇÕES',
    institucional: null,
    escopo: [
      'Teste de estanqueidade do sistema de água quente e fria contemplando os ramais e sub-ramais de alimentação, dos registros de bloqueio até os pontos de utilização. Os pontos de água devem estar plugados e é de responsabilidade do cliente qualquer dano que a falta de vedação deles venha a causar.',
      'Teste de estanqueidade com água e com plugs de borracha dos ramais de esgoto de todos os banheiros, dos pontos de saída das linhas até a conexão com a coluna, com a linha cheia por, no mínimo 30 minutos, se possível passando o “Y”, para testar as conexões da coluna com os ramais, com a linha cheia por, no mínimo 30 minutos. Para este serviço o sistema deverá estar livre, com os vasos desinstalados. É de responsabilidade do cliente qualquer dano que um vazamento venha causar.',
      'Teste de estanqueidade na tubulação de gás da residência, desde o registro geral, até os pontos de consumo para verificar se há vazamentos e em caso positivo localizá-los, caso não haja registro de fechamento, será necessário que o gasômetro esteja desinstalado e o sistema plugado na data de agendamento.',
      'Para a execução dos testes é necessário que não sejam usadas as dependências testadas ou que estejam executando outro tipo de serviço no local, será necessário interditar as dependências de acordo com a solicitação de agendamento.',
      'Caso seja necessário dias intercalados para os testes por fechamento de piso ou forro (teste de esgoto em uma data inicial para piso/laje e teste de água em dias posteriores), deverá ser informado quais sistemas estarão prontos e previsão de entrega para testes.',
      'É necessário o acompanhamento de responsáveis pela obra, que possuam conhecimento dos pontos hidráulicos das edificações e tenham acesso irrestrito as localizações.',
      'Para este serviço é necessário que todos os sistemas contemplados no orçamento estejam ligados e prontos para os testes de estanqueidade, caso alguma tubulação não esteja ligada para os testes e/ou haja falta de água na obra e não tenha tido aviso prévio de adiamento na data agendada e a Equipe de Obra nos chame para retornar em outra data e realizar testes, será cobrada uma taxa de R$ {{taxa_retorno}} pelo deslocamento, agendamento e mão de obra não previstos em contrato por período de trabalho (manhã é um período, tarde outro).',
      'O que não será testado: tubulações de água pluviais, impermeabilização de ambientes, colunas de esgoto e tubulações entre caixas de inspeção.',
      '## Pavimentos a serem testados',
      '{{pavimentos}}',
    ],
    campos: [
      { chave: 'pavimentos', rotulo: 'Pavimentos a serem testados', tipo: 'linhas', obrigatorio: true, padrao: 'Subsolo\nTérreo\nAnexo\nPrimeiro Pavimento', ajuda: 'Um pavimento por linha.' },
      { chave: 'valor_art', rotulo: 'Valor da ART (R$)', tipo: 'moeda', obrigatorio: true },
      { chave: 'taxa_retorno', rotulo: 'Taxa de retorno por período (R$)', tipo: 'moeda', obrigatorio: true, padrao: '450,00' },
    ],
    caixa: {
      rotuloValor: 'Valor dos testes',
      extras: ['Valor da ART: R$ {{valor_art}}'],
      pagamento: '7 dias boleto após a execução do serviço.',
      validadeDias: 10,
      horario: 'Durante a semana em horário comercial',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const DIAGNOSTICO_CONDOMINIO: ModeloInicial = {
  id: 'diagnostico-condominio',
  sigla: 'DIAG',
  nome: 'Diagnóstico — Condomínio vertical',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DIAGNÓSTICO DE USO EFICIENTE DA ÁGUA',
    institucional: 'gestao',
    escopo: [
      'Teste hidrostático na linha de água principal de abastecimento, do hidrômetro de leitura, até os pontos de alimentação dos reservatórios, para verificar se há vazamentos e em caso positivo localizá-los;',
      'Teste hidrostático nas linhas de água enterradas secundárias (se houver), das caixas d’água até os pontos de consumo e/ou pontos intermediários; para verificar se há vazamentos e em caso positivo localizá-los;',
      'Teste hidrostático na rede de hidrante, desde o registro junto a bomba e/ou registro de saída da caixa, até os pontos da rede para verificar se há vazamentos e em caso positivo localizá-los.',
      'Monitoramento do(s) reservatório(s) subterrâneo(s), por um período específico, com intuito de verificar se há vazamentos na estrutura dos reservatórios;',
      'Verificação com aparelho eletrônico, nos registros de limpeza e ladrão de todas as caixas d’água;',
      'Verificação eletrônica nos pontos hidráulicos de todo empreendimento (torneiras, pias, válvulas de descarga, etc);',
      'Regulagem dos aparelhos quando possível e não for necessária a troca de reparo;',
      'Relatório técnico descrevendo problemas encontrados, pontos onde foram realizados regulagem e pontos onde é necessária manutenção corretiva e melhorias (troca de reparos, instalação de metais hidrossanitários e dispositivos economizadores).',
      'Levantamento de dados do Edifício e Análise Técnica.',
      '## Dados do edifício:',
      '- Quantidade de torres: {{torres}}',
      '- Quantidade de andares: {{andares}}',
      '- Quantidade de coberturas: {{coberturas}}',
      '- Quantidade de apartamentos por andar: {{aptos_por_andar}}',
      '- Quantidade de banheiros por apartamento: {{banheiros_por_apto}}',
      '- Quantidade de banheiros na área comum: {{banheiros_area_comum}}',
      '- Total de banheiros: {{total_banheiros}}',
    ],
    campos: [
      { chave: 'torres', rotulo: 'Quantidade de torres', tipo: 'numero', obrigatorio: true, padrao: '1' },
      { chave: 'andares', rotulo: 'Quantidade de andares', tipo: 'numero', obrigatorio: true },
      { chave: 'coberturas', rotulo: 'Quantidade de coberturas', tipo: 'numero', obrigatorio: true, padrao: '0' },
      { chave: 'aptos_por_andar', rotulo: 'Apartamentos por andar', tipo: 'numero', obrigatorio: true },
      { chave: 'banheiros_por_apto', rotulo: 'Banheiros por apartamento', tipo: 'numero', obrigatorio: true },
      { chave: 'banheiros_area_comum', rotulo: 'Banheiros na área comum', tipo: 'numero', obrigatorio: true, padrao: '0' },
      { chave: 'total_banheiros', rotulo: 'Total de banheiros', tipo: 'numero', obrigatorio: true, ajuda: 'A tela calcula sozinha; confira.' },
      { chave: 'taxa_minima_retorno', rotulo: 'Taxa mínima de retorno (R$)', tipo: 'moeda', obrigatorio: true, padrao: '830,00' },
    ],
    caixa: {
      rotuloValor: 'Valor',
      pagamento: 'Boleto bancário a combinar.',
      validadeDias: null,
      horario: 'Segunda a sábado em horário comercial (9:00 às 17:00)',
    },
    observacoes: [
      '> Sendo assim, o que não será testado: colunas de descida de água, colunas e tubulações de esgoto, colunas e tubulações de água pluvial, lajes, telhados, rufos, calhas, tubulações de piscinas, ramais internos dos apartamentos sejam eles de esgoto ou água, tudo aquilo que pode envolver pequenas infiltrações, manchas de umidade ou gotejamento de lajes entre apartamentos, garagem ou qualquer outra área.',
    ],
    tituloTermos: 'CONDIÇÕES PARA REALIZAÇÃO DOS TESTES',
    termos: [
      ...TERMOS_PADRAO.slice(0, -1),
      'Ficando algum apartamento, sala e/ou tubulação a ser testada por falta de acesso, caso o cliente queira que voltemos para realizar os testes, será cobrada a taxa mínima de R$ {{taxa_minima_retorno}}.',
      TERMOS_PADRAO[TERMOS_PADRAO.length - 1],
    ],
  },
};

const DIAGNOSTICO_COMERCIAL: ModeloInicial = {
  id: 'diagnostico-comercial',
  sigla: 'DIAG',
  nome: 'Diagnóstico — Comercial / Industrial',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES: DIAGNÓSTICO DE USO CONSCIENTE DA ÁGUA',
    institucional: 'programa',
    escopo: [
      'Teste hidrostático na linha de água principal de abastecimento, do hidrômetro de leitura, até os pontos de alimentação dos reservatórios, para verificar se há vazamentos e em caso positivo localizá-los;',
      'Teste hidrostático nas linhas de água enterradas secundárias (se houver), das caixas d’água até os pontos de consumo e/ou pontos intermediários; para verificar se há vazamentos e em caso positivo localizá-los;',
      'Teste hidrostático na linha de hidrante, do(s) registro(s) de saída junto às bombas, até os pontos da rede para verificar se há vazamentos e em caso positivo localizá-los;',
      'Monitoramento do(s) reservatório(s) subterrâneo(s), por um período específico, com intuito de verificar se há vazamentos na estrutura dos reservatórios;',
      'Verificação com aparelho eletrônico, nos registros de limpeza e ladrão de todas as caixas d’água;',
      'Verificação eletrônica nos pontos hidráulicos de todo empreendimento (torneiras, pias, válvulas de descarga, etc);',
      'Verificação das torneiras com temporizador mecânico, com intuito de verificar se há necessidade de regulagem do tempo/vazão.',
      'Relatório técnico descrevendo problemas encontrados, pontos onde foram realizados regulagem e pontos onde é necessária manutenção corretiva e melhorias (troca de reparos, instalação de metais hidrossanitários e dispositivos economizadores).',
      'Levantamento de dados da indústria e análise técnica do consumo de água, baseado nos dados fornecidos pelo cliente, tais como planilhas de consumo, conta de água, gastos com compra de água, hidrômetros instalados, número de funcionários, número de visitantes, etc.',
      'Caso seja necessário a integração para acesso ao local dos testes e não for possível efetuar a mesma no dia da execução, será cobrado uma taxa de deslocamento de no mínimo R$ {{taxa_integracao}}.',
    ],
    campos: [{ chave: 'taxa_integracao', rotulo: 'Taxa de deslocamento por integração (R$)', tipo: 'moeda', obrigatorio: true, padrao: '650,00' }],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Boleto bancário com vencimento em 1 dia após a realização do trabalho.',
      validadeDias: 10,
      horario: 'Segunda a sábado em horário comercial',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const HIDRANTE: ModeloInicial = {
  id: 'hidrante',
  sigla: 'HID',
  nome: 'Hidrante',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – DETECÇÃO DE VAZAMENTOS EM TUBULAÇÕES DE HIDRANTE',
    institucional: 'programa',
    escopo: [
      'Propomos testar eletronicamente a rede de hidrante, desde o registro junto a bomba e/ou registro de saída da caixa, até os pontos da rede para verificar se há vazamentos e em caso positivo localizá-los.',
      'Os testes serão realizados com ar comprimido e água simultaneamente para que possamos tornar o som do vazamento audível.',
      'Para os serviços de detecção do vazamento, serão usados equipamentos eletrônicos chamados geofones. Equipamentos que amplificam o som do vazamento e faz com que os técnicos tenham capacidade de localizar o ponto exato do vazamento.',
      'Para execução dos testes, necessitamos de uma pessoa da manutenção acompanhando o trabalho;',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa',
      pagamento: 'Boleto bancário para 7 dias após execução.',
      validadeDias: null,
      horario: '(Serviço a ser realizado aos domingos)',
    },
    observacoes: [
      '> Testes a serem realizados fora do horário comercial da empresa. Sendo assim, caso seja necessário retorno para novos testes, por qualquer seja o motivo, será cobrado o valor de 50% do valor cobrado da visita inicial.',
    ],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const TEMPO_TRABALHO_INFILTRACAO: ModeloInicial = {
  id: 'tempo-trabalho-infiltracao',
  sigla: 'D TRAB',
  nome: 'Tempo de Trabalho — Infiltração',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – SERVIÇOS POR TEMPO DE TRABALHO',
    institucional: null,
    escopo: [
      '> Visando atender os clientes que têm problemas de vazamentos em tubulações ou colunas de água, esgoto ou águas pluviais criamos um formato de trabalho por tempo de serviço.',
      '> Contratando esse serviço o cliente contará com toda a experiência da equipe da Canumã para a localização e o eventual reparo do(s) vazamento(s) encontrado(s).',
      '> Porém, como não é possível dimensionar a extensão do problema sem antes fazer alguns testes e inspeções, optamos em colocar o tempo de trabalho como métrica, cabendo sempre ao cliente, dar continuidade ou não aos trabalhos.',
      'Poderão ser realizados testes de pressão nas tubulações de água que forem possíveis;',
      'Poderão ser realizados testes de estanqueidade nas tubulações de esgoto e pluviais que forem possíveis;',
      'Poderá ser realizada vídeo inspeção, com câmera, das tubulações de esgoto e pluviais que forem possíveis;',
      'Poderá ser realizado o geofonamento das tubulações que forem possíveis;',
      'Poderão ser feitas aberturas em paredes ou pisos com equipamento adequado, sempre com a aprovação do cliente;',
      'Poderão ser realizados os reparos dos vazamentos que foram encontrados, desde que o cliente aprove.',
      'Os serviços serão realizados no mínimo por dois funcionários, registrados, da empresa Canumã;',
      'O serviço deve ser sempre acompanhado de um responsável do condomínio e será prestado da forma mais célere possível, sempre resguardando o patrimônio do cliente e com a devida responsabilidade que é necessária para serviços de hidráulica.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa por dia de trabalho',
      pagamento: 'Boleto bancário com vencimento em 7 dias após a detecção.',
      validadeDias: 10,
      horario: '',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

const TEMPO_TRABALHO_CONSUMO: ModeloInicial = {
  id: 'tempo-trabalho-consumo',
  sigla: 'D TRAB',
  nome: 'Tempo de Trabalho — Consumo',
  tipo: 'orcamento',
  conteudo: {
    titulo: 'PROPOSTA DE TESTES – SERVIÇOS POR TEMPO DE TRABALHO',
    institucional: null,
    escopo: [
      '> Visando atender os clientes que têm problemas de vazamentos em tubulações de água que estão enterradas, mas que não são disponibilizadas plantas hidráulicas e que também não exista um plano de manutenção periódica dos equipamentos, criamos esse modelo de trabalho, por entender que é mais justo, tanto para o cliente como para a empresa.',
      '> Contratando esse serviço o cliente contará com toda a experiência da equipe da Canumã para a localização e o eventual reparo do(s) vazamento(s) encontrado(s).',
      '> Porém, como não é possível dimensionar a extensão do problema sem antes fazer alguns testes e inspeções, optamos em colocar o tempo de trabalho como métrica, cabendo sempre ao cliente, dar continuidade ou não aos trabalhos.',
      'Serão realizados testes de pressão nas tubulações de água que forem possíveis;',
      'Será feito o geofonamento com geofone da marca alemã Sewerin, das tubulações que forem possíveis;',
      'Serão feitas aberturas em paredes ou pisos com equipamento adequado, sempre com a aprovação do cliente;',
      'Caso aprovado pelo cliente, serão feitos os reparos dos vazamentos encontrados ou troca de equipamentos que forem necessários para que seja possível constatar estanqueidade ou vazamento nas tubulações;',
      'Os serviços serão realizados no mínimo por dois funcionários da empresa Canumã;',
      'O serviço deve ser sempre acompanhado de um responsável do condomínio/indústria e será prestado da forma mais célere possível, sempre resguardando o patrimônio do cliente e com a devida responsabilidade que é necessária para serviços de hidráulica.',
      'A Canumã não tem equipe habilitada para jardinagem e colocação de asfalto.',
    ],
    campos: [],
    caixa: {
      rotuloValor: 'Taxa por dia de trabalho',
      pagamento: 'Boleto bancário a combinar.',
      validadeDias: 10,
      horario: '',
    },
    observacoes: [],
    tituloTermos: TITULO_TERMOS,
    termos: TERMOS_PADRAO,
  },
};

/** Na ordem dos cartões da tela "Escolher o modelo". */
export const MODELOS_INICIAIS: ModeloInicial[] = [
  CONSUMO_ALTO_RESIDENCIAL,
  CONSUMO_ALTO_COMERCIAL,
  CONSUMO_ALTO_APARTAMENTO,
  AREA_COMUM,
  INFILTRACAO,
  INFILTRACAO_NOTURNO,
  PISCINA,
  GAS,
  TESTE_PREVENTIVO,
  DIAGNOSTICO_CONDOMINIO,
  DIAGNOSTICO_COMERCIAL,
  HIDRANTE,
  TEMPO_TRABALHO_INFILTRACAO,
  TEMPO_TRABALHO_CONSUMO,
];
