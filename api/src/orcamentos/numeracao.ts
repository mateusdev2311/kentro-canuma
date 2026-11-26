import { Prisma } from '@prisma/client';

/** "26-11" para uma data, no fuso de São Paulo (a virada do mês é a de Brasília, não a UTC). */
export function anoMesDe(data: Date): string {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: '2-digit', month: '2-digit' }).formatToParts(data);
  const ano = partes.find((p) => p.type === 'year')!.value;
  const mes = partes.find((p) => p.type === 'month')!.value;
  return `${ano}-${mes}`;
}

/** 26-11 + 7 → "26-11-007" (acima de 999 o número só cresce: 26-11-1000). */
export const formatarNumero = (anoMes: string, n: number) => `${anoMes}-${String(n).padStart(3, '0')}`;

/**
 * Reserva o próximo número do mês num único comando atômico (sem transação longa): dois atendentes gerando
 * ao mesmo tempo recebem números seguidos e nunca o mesmo. Se a geração falhar depois, o número fica sem uso
 * (um buraco na sequência é aceitável; número repetido, não).
 */
export async function reservarNumero(tx: Prisma.TransactionClient, anoMes: string): Promise<string> {
  const [linha] = await tx.$queryRaw<{ ultimo_numero: number }[]>`
    INSERT INTO sequencias (ano_mes, ultimo_numero) VALUES (${anoMes}, 1)
    ON CONFLICT (ano_mes) DO UPDATE SET ultimo_numero = sequencias.ultimo_numero + 1
    RETURNING ultimo_numero`;
  return formatarNumero(anoMes, Number(linha.ultimo_numero));
}
