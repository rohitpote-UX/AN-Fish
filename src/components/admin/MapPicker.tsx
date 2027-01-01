"use client";

import { useTr } from "@/components/admin/Lang";
import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Map as LMap, Marker } from "leaflet";
import { ExternalLink, Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { parseLocationText, type LatLng } from "@/lib/latLng";

const KARAD: LatLng = { lat: 17.2894, lng: 74.1829 }; // where the map opens when no pin is set yet
const PIN = `<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg"><path d="M18 45C18 45 34 28.5 34 17.5A16 16 0 1 0 2 17.5C2 28.5 18 45 18 45Z" fill="#DC5252" stroke="#fff" stroke-width="2"/><circle cx="18" cy="17.5" r="6" fill="#fff"/></svg>`;
const round = (n: number) => Math.round(n * 1e6) / 1e6;

type Place = { lat: string; lon: string; display_name: string };

/** Map with one movable pin. Submits the point as `lat` and `lng` with the surrounding form. */
export function MapPicker({ initial = null }: { initial?: LatLng | null }) {
  const tr = useTr();
  const [pos, setPos] = useState<LatLng | null>(initial);
  const [q, setQ] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState<"" | "search" | "gps">("");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const start = useRef(initial);

  /** Save the point and, when asked, bring the map to it. */
  const choose = useCallback((p: LatLng, zoom?: number) => {
    const r = { lat: round(p.lat), lng: round(p.lng) };
    setPos(r);
    setMsg("");
    setPlaces([]);
    if (zoom) map.current?.setView(r, zoom);
  }, []);

  useEffect(() => {
    let off = false;
    import("leaflet").then(({ default: L }) => {
      if (off || !box.current) return;
      const m = L.map(box.current, { scrollWheelZoom: false }).setView(start.current ?? KARAD, start.current ? 16 : 9);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' }).addTo(m);
      const mk = L.marker(start.current ?? KARAD, { draggable: true, title: tr("शाखेची जागा"), icon: L.divIcon({ html: PIN, className: "", iconSize: [36, 46], iconAnchor: [18, 45] }) });
      if (start.current) mk.addTo(m);
      mk.on("dragend", () => choose(mk.getLatLng()));
      m.on("click", (e) => choose(e.latlng.wrap()));
      map.current = m;
      marker.current = mk;
    }).catch(() => setMsg(tr("नकाशा उघडला नाही. इंटरनेट तपासा आणि पान पुन्हा उघडा.")));
    return () => { off = true; map.current?.remove(); map.current = null; marker.current = null; };
    // `tr` is left out on purpose: switching the language must not rebuild the map and lose the pin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choose]);

  // keep the pin on the chosen point
  useEffect(() => {
    if (!map.current || !marker.current) return;
    if (pos) marker.current.setLatLng(pos).addTo(map.current);
    else marker.current.remove();
  }, [pos]);

  const search = async () => {
    const t = q.trim();
    if (!t || busy) return;
    setPlaces([]);
    setMsg("");
    const p = parseLocationText(t);
    if (p) { choose(p, 17); return; }
    if (/^https?:\/\//i.test(t)) { setMsg(tr("या लिंकमध्ये जागेचे आकडे नाहीत. Google Maps मध्ये जागेवर राइट-क्लिक करून आकडे कॉपी करा आणि इथे पेस्ट करा.")); return; }
    setBusy("search");
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&accept-language=mr,en&q=${encodeURIComponent(t)}`);
      if (!r.ok) throw new Error();
      const list = (await r.json()) as Place[];
      if (list.length) setPlaces(list);
      else setMsg(tr("जागा सापडली नाही. गाव किंवा चौकाचे नाव टाकून पहा, मग नकाशावर पिन नेमकी लावा."));
    } catch {
      setMsg(tr("शोध चालला नाही. थोड्या वेळाने पुन्हा प्रयत्न करा किंवा नकाशावर थेट दाबा."));
    }
    setBusy("");
  };

  const gps = () => {
    setMsg("");
    if (!("geolocation" in navigator)) { setMsg(tr("या फोनवर / ब्राउझरवर लोकेशन मिळत नाही.")); return; }
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      (g) => { setBusy(""); choose({ lat: g.coords.latitude, lng: g.coords.longitude }, 17); if (g.coords.accuracy > 100) setMsg(tr("लोकेशन अंदाजे आहे (सुमारे {0} मीटर). पिन ओढून नेमकी जागा लावा.", Math.round(g.coords.accuracy))); },
      () => { setBusy(""); setMsg(tr("लोकेशन मिळाले नाही. ब्राउझरमध्ये लोकेशनची परवानगी द्या.")); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const btn = "flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:opacity-60";
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1 text-sm font-semibold">{tr("शाखेचे लोकेशन (नकाशा)")}</legend>
      <p className="mb-3 text-xs text-[#071C2C]/65">{tr("जागा शोधा किंवा नकाशावर दुकानाच्या जागी दाबा. पिन ओढून नेमकी जागा लावता येते.")}</p>
      <input type="hidden" name="lat" value={pos?.lat ?? ""} />
      <input type="hidden" name="lng" value={pos?.lng ?? ""} />

      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(); } }}
          aria-label={tr("जागा शोधा")} placeholder={tr("गाव, चौक, किंवा Google Maps लिंक")}
          className="h-11 w-full min-w-0 flex-1 rounded-xl border border-[#071C2C]/15 bg-white px-3.5 text-base outline-none focus:border-[#0EA5A0] focus:ring-4 focus:ring-[#0EA5A0]/15" />
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button type="button" onClick={search} disabled={!!busy} className={`${btn} bg-[#071C2C] text-white hover:bg-[#0B7F7B]`}>{busy === "search" ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}{" "}{tr("शोधा")}</button>
          <button type="button" onClick={gps} disabled={!!busy} className={`${btn} border border-[#071C2C]/15 bg-white hover:bg-[#071C2C]/5`}>{busy === "gps" ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}{" "}{tr("माझे लोकेशन")}</button>
        </div>
      </div>

      {places.length > 0 && (
        <ul className="mt-2 divide-y divide-[#071C2C]/8 overflow-hidden rounded-xl bg-white ring-1 ring-[#071C2C]/15">
          {places.map((p, i) => (
            <li key={i}><button type="button" onClick={() => choose({ lat: Number(p.lat), lng: Number(p.lon) }, 16)} className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-[#0EA5A0]/8"><MapPin className="mt-0.5 size-4 shrink-0 text-[#0B7F7B]" />{p.display_name}</button></li>
          ))}
        </ul>
      )}
      <p role="status" className={msg ? "mt-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900" : "sr-only"}>{msg}</p>

      {/* `isolate` keeps Leaflet's high z-indexes under the admin header and drawers */}
      <div ref={box} role="application" aria-label={tr("शाखेच्या लोकेशनचा नकाशा")} className="isolate mt-3 h-72 w-full overflow-hidden rounded-2xl bg-[#E8EEF1] ring-1 ring-[#071C2C]/15 sm:h-96 [&_a]:!min-h-0" />

      <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {pos ? (
          <>
            <span className="flex items-center gap-1.5 font-bold text-[#0B7F7B]"><MapPin className="size-4" />{" "}{tr("पिन लावली:")}{" "}<span className="tabular-nums">{pos.lat}, {pos.lng}</span></span>
            <a href={`https://www.google.com/maps/search/?api=1&query=${pos.lat},${pos.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-bold text-[#071C2C] hover:underline">{tr("Google Maps वर तपासा")}{" "}<ExternalLink className="size-3.5" /></a>
            <button type="button" onClick={() => setPos(null)} className="flex items-center gap-1 font-bold text-red-700 hover:underline"><X className="size-4" />{" "}{tr("पिन काढा")}</button>
          </>
        ) : <span className="text-[#071C2C]/65">{tr("अजून पिन लावली नाही (ऐच्छिक)")}</span>}
      </div>
    </fieldset>
  );
}
