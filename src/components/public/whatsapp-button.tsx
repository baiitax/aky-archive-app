import { FaWhatsapp } from 'react-icons/fa';
import { FOOTER_CONTENT } from '@/lib/legacy-content/site';

const WHATSAPP_NUMBER = FOOTER_CONTENT.phone.replace(/\D+/g, '');
const WHATSAPP_MESSAGE =
  'Assalamu Alaikum, I am reaching out via the AKY Archive (Official Digital Archive of the Executive Governor of Kano State). I would like to make an inquiry regarding: ';
const WHATSAPP_HREF = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Reach out to the AKY Archive team on WhatsApp"
      className="no-print group fixed bottom-5 left-5 z-40 inline-flex min-h-[48px] min-w-[48px] items-center gap-2.5 rounded-full border border-[#C49B47]/40 bg-[#0B4D32] px-3.5 text-white shadow-lg ring-1 ring-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#128C7E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C49B47] focus-visible:ring-offset-2 sm:px-4"
    >
      <FaWhatsapp className="h-5 w-5 shrink-0 text-[#4ADE80] transition-colors group-hover:text-white" aria-hidden="true" />
      <span className="hidden text-xs font-semibold tracking-wide sm:inline">WhatsApp</span>
    </a>
  );
}
