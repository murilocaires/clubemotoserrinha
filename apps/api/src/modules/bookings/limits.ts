import { formatCalendarDate, todayInBahia } from "@clube/contracts";

const HOUR_MS = 3_600_000;
export const LIMIT_WINDOW_MS = 24 * HOUR_MS;
export const MAX_BOOKINGS_PER_PHONE = 5;
export const MAX_BOOKINGS_PER_IP = 60;

const bahiaHour = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Bahia",
  hour: "numeric",
  hourCycle: "h23",
});

/**
 * Recebe o instante do pedido que completou o limite. Devolve `null` quando já se pode pedir
 * de novo; senão, quando tentar, arredondado para a hora cheia seguinte de Serrinha.
 */
export function retryAfter(limitReachedAt: Date, now: Date) {
  const releasedAt = limitReachedAt.getTime() + LIMIT_WINDOW_MS;
  if (releasedAt <= now.getTime()) return null;
  // O fuso da Bahia tem deslocamento de horas inteiras, então a hora cheia em UTC é a mesma.
  const retryAt = new Date(Math.ceil(releasedAt / HOUR_MS) * HOUR_MS);
  return {
    seconds: Math.ceil((retryAt.getTime() - now.getTime()) / 1000),
    label: `${formatCalendarDate(todayInBahia(retryAt))}, a partir de ${Number(bahiaHour.format(retryAt))}h`,
  };
}
