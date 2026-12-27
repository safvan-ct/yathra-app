// Support contact (WhatsApp), used by the auth pages and Contribute. Number from VITE_WHATSAPP_NUMBER.
export const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || "917560838394";

export const whatsappLink = (text = "") =>
	`https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
