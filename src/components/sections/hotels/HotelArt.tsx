import Image from "next/image";

/** Scalloped "darbar" arch, drawn in a 100×100 box and stretched to the photo. */
const ARCH = "M0 100V40Q0 28 8 27Q9 15 20 16Q23 6 34 8Q42 7 50 0Q58 7 66 8Q77 6 80 16Q91 15 92 27Q100 28 100 40V100Z";
const mask = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${ARCH}'/></svg>`,
)}")`;

export function ShahiArch({ src, alt, sizes, priority, className = "" }: { src: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <div
        className="absolute inset-0"
        style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}
      >
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" />
      </div>
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute -inset-2.5 h-[calc(100%+1.25rem)] w-[calc(100%+1.25rem)] overflow-visible">
        <path d={ARCH} fill="none" stroke="#E0B252" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

const WAVE = "M0 20Q50 0 100 20T200 20T300 20T400 20T500 20T600 20T700 20T800 20V120H0Z";

/** Evening sea: a round plate of surmai sets into the waves like the sun. */
export function SurmaiSea({ alt, priority, className = "" }: { alt: string; priority?: boolean; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div aria-hidden="true" className="absolute left-1/2 top-[47%] aspect-square h-[106%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,178,94,0.55)_0%,rgba(255,178,94,0.16)_36%,transparent_62%)]" />
      <div className="absolute left-1/2 top-[10%] aspect-square h-[74%] -translate-x-1/2 overflow-hidden rounded-full bg-[#FFE3BD] ring-[6px] ring-[#FFD9A3]">
        <Image src="/media/hero/surmai-large.webp" alt={alt} fill sizes="(min-width:1024px) 460px, 80vw" priority={priority} className="object-cover" />
      </div>
      {[
        ["#1487BE", "h-[36%]", "anf-wave"],
        ["#0A5F8F", "h-[27%]", "anf-wave anf-wave-slow"],
        ["#063A63", "h-[17%]", "anf-wave"],
      ].map(([fill, h, anim]) => (
        <svg key={h} aria-hidden="true" viewBox="0 0 800 120" preserveAspectRatio="none" className={`absolute -bottom-px left-0 w-[200%] ${h} ${anim}`}>
          <path d={WAVE} fill={fill} />
        </svg>
      ))}
    </div>
  );
}
