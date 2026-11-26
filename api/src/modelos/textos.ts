// Textos que se repetem nos modelos da Canumã (lidos dos .docx em modelos-orcamento/, 26/11/2026).

export interface BlocoInstitucional {
  titulo: string;
  paragrafos: string[];
  /** Linha final em destaque. */
  chamada: string;
}

export const INSTITUCIONAL: Record<'programa' | 'gestao', BlocoInstitucional> = {
  programa: {
    titulo: 'CONHEÇA O PROGRAMA DE USO EFICIENTE DE ÁGUA CANUMÃ COM MONITORAMENTO EM TEMPO REAL DE CONSUMO',
    paragrafos: [
      'No Programa de Uso Eficiente de Água Canumã, oferecemos um sistema completo de gestão de demanda e oferta de água em empreendimentos comerciais, residenciais e industriais, com o objetivo de zerar perdas por meio do monitoramento do consumo de água em tempo real e assim solucionar problemas com agilidade e levar ao cliente um pay back rápido.',
      'Avaliamos o sistema para diagnosticar problemas, detectar vazamentos, implantar novas tecnologias, reduzir consumo e desenvolver estudos de viabilidade para uso de equipamentos hidráulicos eficientes de forma precisa, unindo tecnologia e eficiência de serviços.',
      'Nosso foco é a água!',
      'Acreditamos que o Programa de Uso Eficiente de Água Canumã é um serviço estratégico para o desenvolvimento de operações mais sustentáveis nos empreendimentos, visando atingir metas de consumo estabelecidas e desperdício zero.',
    ],
    chamada: 'Solicite um orçamento. Não desperdice água. Não desperdice dinheiro.',
  },
  gestao: {
    titulo: 'CONHEÇA A GESTÃO DE CONSUMO DE ÁGUA CANUMÃ COM MONITORAMENTO EM TEMPO REAL DE CONSUMO',
    paragrafos: [
      'Na Gestão de Consumo de Água Canumã, oferecemos um sistema completo de gestão de demanda e oferta de água em empreendimentos comerciais, residenciais e industriais, com o objetivo de zerar perdas por meio do monitoramento do consumo de água em tempo real e assim solucionar problemas com agilidade e levar ao cliente um pay back rápido.',
      'Avaliamos o sistema para diagnosticar problemas, detectar vazamentos, implantar novas tecnologias, reduzir consumo e desenvolver estudos de viabilidade para uso de equipamentos hidráulicos eficientes de forma precisa, unindo tecnologia e eficiência de serviços.',
      'Nosso foco é a água!',
      'Acreditamos que a Gestão de Consumo de Água Canumã é um serviço estratégico para o desenvolvimento de operações mais sustentáveis nos empreendimentos, visando atingir metas de consumo estabelecidas e desperdício zero.',
    ],
    chamada: 'Solicite um orçamento. Não desperdice água. Não desperdice dinheiro.',
  },
};

export const TITULO_TERMOS = 'CONDIÇÕES E TERMOS DE GARANTIA PARA REALIZAÇÃO DOS TESTES';

/** Termos do modelo 1 (iguais nos demais, salvo quebras de linha). "vista técnica" corrigido para "visita técnica". */
export const TERMOS_PADRAO: string[] = [
  'Que não haja barulho. Que haja água e energia elétrica e que não sejam usadas as dependências testadas. Que tenhamos acesso aos locais que serão testados e a todos os pontos da tubulação, caso não seja possível a execução por falta de acesso ou cancelamento sem aviso, será cobrado o valor integral da proposta e caso o cliente queira novos testes, o orçamento será renovado com as mesmas condições;',
  'Que tenha uma pessoa responsável para manuseio dos equipamentos, bombas, registros etc. e que conheça as tubulações que serão testadas para acompanhar os testes.',
  'Nossos testes duram em média, de 1 a 4 horas, porém em alguns casos eles podem se alongar, portanto não consideramos horário para o fim dos testes.',
  'Testes que não forem possíveis concluir por qualquer motivo - barulho, falta de acesso aos pontos, falta de responsável para acompanhar, falta de manutenção dos equipamentos hidráulicos etc., serão cobrados integralmente;',
  'Caso o cliente queira que retornemos para novos testes, o orçamento será renovado com as mesmas condições;',
  'Caso não haja vazamentos nas tubulações testadas a taxa será cobrada integralmente.',
  'Só serão testadas as tubulações mencionadas no orçamento, cabendo à Canumã responsabilidade apenas sobre elas. Caso sejam localizados por terceiros vazamentos em outras tubulações, não cabe a devolução da taxa.',
  'Importante deixar claro que “a Canumã não testa tudo” e também não “Acha todos os vazamentos de uma vez”, em 90% dos casos o problema é resolvido com apenas uma visita, porém há casos que são necessárias novas visitas técnicas e testes em outras tubulações das que inicialmente orçadas.',
  'Nossos serviços de detecção são garantidos por 30 dias, período esse, que caso haja um novo vazamento não será cobrada taxa alguma para localizá-lo. Porém, não retornaremos apenas para fazer novos testes nas tubulações, pois isso é de responsabilidade do profissional contratado para fazer o reparo.',
  'Se retornarmos e não houver vazamentos nas linhas que testamos ou o vazamento estiver no mesmo local demarcado anteriormente, será cobrada uma taxa igual ao valor cobrado na primeira visita. Além disso, nossos serviços de detecção não incluem a exposição do vazamento, nem esperamos a abertura do ponto por terceiros. Também não inclui o reparo do vazamento. Há casos que só é possível a localização do segundo vazamento após o reparo do primeiro.',
  'Na conclusão de nossos testes, demarcamos cerca de meio metro quadrado ou um ponto específico de vazamento. É de total responsabilidade do profissional contratado pelo cliente para fazer o reparo, se por opção própria, ele resolver quebrar mais pontos dentro do estabelecimento do que aqueles que foram demarcados pela nossa Equipe Técnica.',
  'Em alguns casos só é possível a localização de um segundo vazamento após o reparo do primeiro, não cabe devolução de taxa por causa de vazamentos localizados por qualquer outro profissional que não os da Canumã. É imprescindível que o cliente entre em contato com a empresa por qualquer motivo de dúvida, principalmente se essas dúvidas colocarem em xeque o relatório emitido pela empresa.',
  'Caso haja vazamento, será encaminhada uma nova proposta para correção. Nossos reparos são garantidos por um ano, período esse que, caso haja um vazamento no mesmo local por defeitos de mão de obra, o cliente não pagará nem pela detecção nem pelo reparo. Após o reparo realizado pela nossa equipe, serão feitos novos testes para verificação se há ou não novos vazamentos.',
  'Se a forma de pagamento acordada for em boleto bancário após 5 dias de atraso do pagamento a instituição bancária AUTOMATICAMENTE faz o envio do título para protesto, fazendo com que a Canumã fique impossibilitada de tomar qualquer medida para reverter a situação.',
  'O cancelamento do agendamento deverá ser feito com no mínimo 05 horas de antecedência por e-mail: {{email_atendente}}, caso o agendamento não for cancelado com antecedência, será cobrado a taxa integral da visita técnica orçada.',
];

/** Versão mais curta, do modelo de Gás (8). */
export const TERMOS_GAS: string[] = [
  'Que não haja barulho. Que haja água e energia elétrica e que não sejam usadas as dependências testadas. Que tenhamos acesso aos locais que serão testados e a todos os pontos da tubulação.',
  'Que tenha uma pessoa responsável para manuseio dos equipamentos, bombas, registros etc. e que conheça as tubulações que serão testadas para acompanhar os testes. Nossos testes duram em média, de 1 a 4 horas, porém em alguns casos eles podem se alongar, portanto não consideramos horário para o fim dos testes.',
  'Caso não haja vazamentos nas tubulações testadas a taxa será cobrada integralmente.',
  'Só serão testadas as tubulações mencionadas no orçamento, cabendo à Canumã responsabilidade apenas sobre elas. Caso sejam localizados por terceiros vazamentos em outras tubulações, não cabe a devolução da taxa.',
  'Importante deixar claro que “a Canumã não testa tudo” e também não “Acha todos os vazamentos de uma vez”, em 90% dos casos o problema é resolvido com apenas uma visita, porém há casos que são necessárias novas visitas técnicas e testes em outras tubulações das que inicialmente orçadas.',
  'Nossos serviços de detecção não incluem a exposição do vazamento, nem esperamos a abertura do ponto por terceiros. Também não inclui o reparo do vazamento. Há casos que só é possível a localização do segundo vazamento após o reparo do primeiro.',
  'Na conclusão de nossos testes, demarcamos cerca de meio metro quadrado ou um ponto específico de vazamento. É de total responsabilidade do profissional contratado pelo cliente para fazer o reparo, se por opção própria, ele resolver quebrar mais pontos dentro do estabelecimento do que aqueles que foram demarcados pela nossa Equipe Técnica.',
  'Em alguns casos só é possível a localização de um segundo vazamento após o reparo do primeiro, não cabe devolução de taxa por causa de vazamentos localizados por qualquer outro profissional que não os da Canumã. É imprescindível que o cliente entre em contato com a empresa por qualquer motivo de dúvida, principalmente se essas dúvidas colocarem em xeque o relatório emitido pela empresa.',
  'Caso haja vazamento, será encaminhada uma proposta para correção, nossos reparos são garantidos por um ano, período esse que, caso haja um vazamento no mesmo local por defeitos de mão de obra, o cliente não pagará nem pela detecção nem pelo reparo. Após o reparo realizado pela nossa equipe, serão feitos novos testes para verificação se há ou não novos vazamentos.',
  'Se a forma de pagamento acordada for em boleto bancário após 5 dias de atraso do pagamento a instituição bancária AUTOMATICAMENTE faz o envio do título para protesto, fazendo com que a Canumã fique impossibilitada de tomar qualquer medida para reverter a situação.',
];

export const ENCERRAMENTO = 'A Canumã agradece o contato e está à disposição em caso de dúvidas. Não hesite em nos contatar, será um prazer atendê-lo(s).';

/** Frase padrão que acompanha o orçamento no WhatsApp. */
export const MENSAGEM_PADRAO = 'Peço por gentileza de ler com atenção tudo o que está no orçamento. Caso aprove, só me avisar por aqui que agendamos :)';
