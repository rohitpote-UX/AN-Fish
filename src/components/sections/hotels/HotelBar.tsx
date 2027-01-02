import { Navigation, Phone } from "lucide-react";
import { pick, telHref, type Hotel } from "@/data/hotels";

/** Phones: bottom bar that calls this hotel (the site-wide store bar is hidden on hotel pages). */
export function HotelBar({ hotel: h, locale }: { hotel: Hotel; locale: string }) {
  const t = (mr: string, en: string, hi: string) => pick({ mr, en, hi }, locale);
  return (
    <nav aria-label={t("हॉटेलशी संपर्क", "Contact the hotel", "होटल से संपर्क")} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[1.5fr_1fr] gap-2.5 whitespace-nowrap border-t border-[#071C2C]/10 bg-white/95 px-3 pt-2 backdrop-blur-md sm:hidden" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}>
      <a href={telHref(h.phones[0].number)} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#0A6FA8] text-[1rem] font-extrabold text-white">
        <Phone className="size-5" /> {t("हॉटेलला कॉल करा", "Call the hotel", "होटल को कॉल करें")}
      </a>
      <a href={h.mapUrl} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#E9F7FF] text-[1rem] font-extrabold text-[#063A63]">
        <Navigation className="size-5" /> {t("नकाशा", "Map", "नक्शा")}
      </a>
    </nav>
  );
}
