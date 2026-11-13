// Prazo do direito de arrependimento (CDC – Lei 8.078/1990, art. 49): 7 dias a contar da contratação.
export const DIAS_ARREPENDIMENTO = 7;

/**
 * Último instante para desistir com reembolso: fim do 7º dia após a data da contratação, no horário
 * de Brasília. Ex.: contratou em 13/11 (qualquer hora) → pode desistir até 20/11 às 23:59:59.
 */
export function limiteArrependimento(contratadoEm: Date): Date {
  const brt = new Date(contratadoEm.getTime() - 3 * 3600_000); // data civil em Brasília (UTC-3)
  const fimDoDiaUtc = Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate() + DIAS_ARREPENDIMENTO, 23, 59, 59, 999);
  return new Date(fimDoDiaUtc + 3 * 3600_000);
}
