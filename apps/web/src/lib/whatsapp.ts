import { type AdminBooking, formatCalendarDate } from "@clube/contracts";
import { panel } from "@/content/panel";

/** Conversa com a mensagem pronta para a situação do pedido. `null` se o contato foi apagado. */
export function whatsappLink(booking: AdminBooking): string | null {
  const { customerName, customerPhone, status } = booking;
  if (!customerPhone) return null;
  const message = panel.whatsapp[status]({
    name: customerName?.split(" ")[0] ?? "",
    code: booking.code,
    bike: booking.modelName,
    start: formatCalendarDate(booking.startDate),
    end: formatCalendarDate(booking.endDate),
  });
  return `https://wa.me/${customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
