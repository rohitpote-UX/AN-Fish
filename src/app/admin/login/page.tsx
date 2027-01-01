import { LangSwitch } from "@/components/admin/Lang";
import { getTr } from "@/lib/adminLang";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { adminHref } from "@/lib/adminAuth";
import { LoginForm } from "./LoginForm";

function Fish({ className, flip = false }: { className: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 64 32" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 16c8-10 26-12 40-6l10-7-3 13 3 13-10-7C30 28 12 26 4 16Z" fill="currentColor" />
      <circle cx="14" cy="14" r="1.8" fill="#071C2C" />
    </svg>
  );
}

/** Decorative sea: light rays, bubbles, swimming fish and layered waves (pure SVG, no images). */
function SeaArt() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-20 left-1/4 h-[70vh] w-24 rotate-12 bg-gradient-to-b from-[#5EEAD4]/10 to-transparent blur-xl" />
      <div className="absolute -top-20 right-1/3 h-[60vh] w-16 -rotate-12 bg-gradient-to-b from-[#5EEAD4]/8 to-transparent blur-xl" />
      <Fish className="absolute left-[8%] top-[22%] w-16 text-[#0EA5A0]/25 [animation:float-slow_9s_ease-in-out_infinite]" />
      <Fish className="absolute right-[10%] top-[38%] w-24 text-[#0A9AD9]/20 [animation:float-delayed_11s_ease-in-out_infinite]" flip />
      <Fish className="absolute left-[14%] bottom-[30%] w-10 text-[#5EEAD4]/20 [animation:float-delayed_8s_ease-in-out_infinite]" flip />
      <Fish className="absolute right-[18%] bottom-[22%] w-14 text-[#0EA5A0]/20 [animation:float-slow_10s_ease-in-out_infinite]" />
      {[12, 22, 78, 88, 64].map((x, i) => <span key={x} className="absolute bottom-24 size-2 rounded-full border border-white/20 [animation:float-slow_7s_ease-in-out_infinite]" style={{ left: `${x}%`, animationDelay: `${i * 0.9}s` }} />)}
      <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full">
        <path d="M0 120 C240 80 480 160 720 120 S1200 80 1440 120 V220 H0Z" fill="#0EA5A0" fillOpacity=".10" />
        <path d="M0 160 C260 120 520 200 760 160 S1220 130 1440 165 V220 H0Z" fill="#0A9AD9" fillOpacity=".12" />
        <path d="M0 195 C300 170 560 220 820 195 S1260 180 1440 200 V220 H0Z" fill="#04121D" fillOpacity=".7" />
      </svg>
    </div>
  );
}

export default async function AdminLoginPage() {
  const tr = await getTr();
  if (await getSession()) redirect(await adminHref("/"));

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#071C2C] px-4 pb-[calc(2.5rem+var(--sab))] pt-[calc(2.5rem+var(--sat))] font-[Baloo_2,sans-serif]">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(13,148,136,0.35),transparent_70%)]" />
      <SeaArt />
      <div className="relative w-full max-w-[420px]">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          <span className="grid size-20 place-items-center overflow-hidden rounded-full bg-white shadow-[0_18px_50px_-12px_rgba(13,148,136,0.6)]">
            <Image src="/brand/an-fish-logo-badge.webp" alt="AN Fish World" width={80} height={80} priority className="size-full object-contain p-1" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold">AN FISH WORLD</h1>
          <p className="mt-1 text-sm font-medium text-[#5EEAD4]">{tr("शाखा व्यवस्थापन पॅनेल")}</p>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-[#071C2C]">{tr("लॉगिन")}</h2>
            <LangSwitch />
          </div>
          <p className="mt-1 text-sm text-[#071C2C]/60">{tr("तुमच्या शाखेचा आयडी आणि पासवर्ड टाका.")}</p>
          <LoginForm />
        </div>

        <p className="mt-5 text-center text-sm text-white/70">{tr("पासवर्ड विसरलात?")}{" "}<a href="https://abnexa.in" target="_blank" rel="noopener noreferrer" className="font-bold text-[#5EEAD4] underline-offset-4 hover:underline">{tr("Abnexa ला संपर्क करा")}</a></p>
        <p className="mt-3 text-center text-xs text-white/40">Powered by Abnexa · abnexa.in</p>
      </div>
    </main>
  );
}
