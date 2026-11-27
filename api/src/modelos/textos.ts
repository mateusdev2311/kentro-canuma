// Textos que se repetem nos modelos da Canumã, LITERAIS como nos .docx de modelos-orcamento/ (26/11/2026).
import { Institucional } from './tipos';

export interface BlocoInstitucional {
  titulo: string;
  paragrafos: string[];
  /** Linha final em destaque. */
  chamada: string;
}

const AVALIAMOS =
  'Avaliamos o sistema para diagnosticar problemas, detectar vazamentos, implantar novas tecnologias, reduzir consumo e desenvolver estudos de viabilidade para uso de equipamentos hidráulicos eficientes de forma precisa, unindo tecnologia e eficiência de serviços.';
const FOCO = 'Nosso foco é a água!';
const CHAMADA = 'Solicite um orçamento. Não desperdice água. Não desperdice dinheiro.';

export const INSTITUCIONAL: Record<Institucional, BlocoInstitucional> = {
  // Modelos 1, 2, 5, 6, 7, 9 e 10.
  programa: {
    titulo: 'CONHEÇA O PROGRAMA DE USO EFICIENTE DE ÁGUA CANUMÃ COM MONITORAMENTO EM TEMPO REAL DE CONSUMO',
    paragrafos: [
      'No Programa de Uso Eficiente de Água Canumã, oferecemos um sistema completo de gestão de demanda e oferta de água em empreendimentos comerciais, residenciais e industriais, com o objetivo de zerar perdas por meio do monitoramento do consumo de água em tempo real e assim solucionar problemas com agilidade e levar ao cliente um pay back rápido.',
      AVALIAMOS,
      FOCO,
      'Acreditamos que o Programa de Uso Eficiente de Água Canumã é um serviço estratégico para o desenvolvimento de operações mais sustentáveis nos empreendimentos, visando atingir metas de consumo estabelecidas e desperdício zero.',
    ],
    chamada: CHAMADA,
  },
  // Modelo 4 (Diagnóstico Cond. Verticais).
  gestao: {
    titulo: 'CONHEÇA A GESTÃO DE CONSUMO DE ÁGUA CANUMÃ COM MONITORAMENTO EM TEMPO REAL DE CONSUMO',
    paragrafos: [
      'Na Gestão de Consumo de Água Canumã, oferecemos um sistema completo de gestão de demanda e oferta de água em empreendimentos comerciais, residenciais e industriais, com o objetivo de zerar perdas por meio do monitoramento do consumo de água em tempo real, e assim solucionar problemas com agilidade e levar ao cliente um pay back rápido.',
      AVALIAMOS,
      FOCO,
      'Acreditamos que a Gestão de Consumo de Água Canumã é um serviço estratégico para o desenvolvimento de operações mais sustentáveis nos empreendimentos, visando atingir metas de consumo estabelecidas e desperdício zero.',
    ],
    chamada: CHAMADA,
  },
  // Modelo 23 (Detecção Área comum).
  gestao_online: {
    titulo: 'CONHEÇA A GESTÃO DE CONSUMO DE ÁGUA CANUMÃ COM MONITORAMENTO ON LINE DE CONSUMO',
    paragrafos: [
      'Na Gestão de Consumo de Água Canumã, oferecemos um sistema completo de gestão de demanda e oferta de água em empreendimentos comerciais, residenciais e industriais, com o objetivo de zerar perdas por meio do monitoramento do consumo de água em tempo real- on line - e assim solucionar problemas com agilidade e levar ao cliente um pay back rápido.',
      AVALIAMOS,
      FOCO,
      'Acreditamos que a Gestão de Consumo de Água Canumã é um serviço estratégico para o desenvolvimento de operações mais sustentáveis nos empreendimentos, visando atingir metas de consumo estabelecidas e desperdício zero.',
    ],
    chamada: CHAMADA,
  },
};

/** Para modelos novos criados na Gestão sem encerramento próprio. */
export const ENCERRAMENTO = 'A Canumã agradece o contato e está à disposição em caso de dúvidas. Não hesite em nos contatar, será um prazer atendê-lo(s).';

/** Frase padrão que acompanha o orçamento no WhatsApp. */
export const MENSAGEM_PADRAO = 'Peço por gentileza de ler com atenção tudo o que está no orçamento. Caso aprove, só me avisar por aqui que agendamos :)';
