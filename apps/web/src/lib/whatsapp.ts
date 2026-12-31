import { type AdminBooking, formatCalendarDate } from "@clube/contracts";
import { panel } from "@/content/panel";

/** Sem telefone, o WhatsApp pergunta para quem enviar. */
const chatUrl = (phone: string, message: string) =>
  `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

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
  return chatUrl(customerPhone, message);
}

/** Conversa com o link de nova senha (RP-25). O código vai depois do `#`, fora do servidor. */
export const passwordLinkChat = (
  { token, name, phone }: { token: string; name: string; phone: string },
  origin: string,
) =>
  chatUrl(phone, panel.passwordMessage(name.split(" ")[0] ?? "", `${origin}/nova-senha#${token}`));

/** Endereço para a pessoa da equipe criar a senha (RP-32). */
export const staffLinkUrl = (token: string, origin: string) =>
  `${origin}/nova-senha?equipe=1#${token}`;

export const staffLinkChat = (name: string, url: string) =>
  chatUrl("", panel.staff.message(name.split(" ")[0] ?? "", url));
