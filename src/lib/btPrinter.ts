/**
 * Direct Bluetooth printing to a thermal (ESC/POS) receipt printer from the browser, without the print dialog.
 *
 * - Uses Web Bluetooth (Chrome / Edge on Windows, Mac, Android). The printer must support Bluetooth Low Energy (BLE).
 * - Marathi text is drawn on a canvas and sent as a black-and-white image (GS v 0), because these printers
 *   have no Devanagari font of their own.
 * - The chosen printer and the "use Bluetooth" choice are remembered per device (this browser), not per branch.
 */
import type { BillData } from "@/lib/pos";
import { billEscText, billFontReady, drawBill, type PrintOpts } from "@/lib/billRender";

/* ---------- minimal Web Bluetooth types (not in TypeScript's DOM lib) ---------- */
type Char = {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithResponse?: (d: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (d: BufferSource) => Promise<void>;
  writeValue: (d: BufferSource) => Promise<void>;
};
type Service = { getCharacteristics: () => Promise<Char[]> };
type Gatt = { connected: boolean; connect: () => Promise<Gatt>; disconnect: () => void; getPrimaryServices: () => Promise<Service[]> };
type Device = { id: string; name?: string; gatt?: Gatt; addEventListener: (t: string, f: () => void) => void };
type Bt = {
  requestDevice: (o: { acceptAllDevices: boolean; optionalServices: (string | number)[] }) => Promise<Device>;
  getDevices?: () => Promise<Device[]>;
};
const bt = (): Bt | null => (typeof navigator !== "undefined" && "bluetooth" in navigator ? (navigator as unknown as { bluetooth: Bt }).bluetooth : null);

// Services used by common 58/80 mm BLE receipt printers (Goojprt, MTP-II, PT-210, Xprinter, "BlueTooth Printer", ISSC modules…)
const SERVICES: (string | number)[] = [
  0x18f0, 0xff00, 0xffe0, 0xfff0, 0xae30, 0xff12,
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
  "000018f0-0000-1000-8000-00805f9b34fb",
];

const KEY = "anfish-printer"; // { mode: "bt" | "browser", name?: string }
export type PrinterPref = { mode: "bt" | "browser"; name?: string };
export function getPrinterPref(): PrinterPref {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && (v.mode === "bt" || v.mode === "browser")) return v; } catch {}
  return { mode: "browser" };
}
export function setPrinterPref(p: PrinterPref) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} }
export const bluetoothSupported = () => !!bt();

let device: Device | null = null;
let char: Char | null = null;

async function findWritable(gatt: Gatt): Promise<Char> {
  const services = await gatt.getPrimaryServices();
  for (const s of services) {
    let cs: Char[] = [];
    try { cs = await s.getCharacteristics(); } catch { continue; }
    const c = cs.find((x) => x.properties.writeWithoutResponse) ?? cs.find((x) => x.properties.write);
    if (c) return c;
  }
  throw new Error("NO_WRITE");
}

async function open(d: Device) {
  if (!d.gatt) throw new Error("NO_GATT");
  const g = d.gatt.connected ? d.gatt : await d.gatt.connect();
  char = await findWritable(g);
  device = d;
  d.addEventListener("gattserverdisconnected", () => { char = null; });
}

/** Ask the user to pick the printer (must be called from a click). Remembers it on this device. */
export async function choosePrinter(): Promise<string> {
  const b = bt();
  if (!b) throw new Error("NO_BT");
  const d = await b.requestDevice({ acceptAllDevices: true, optionalServices: SERVICES });
  await open(d);
  const name = d.name || "Bluetooth printer";
  setPrinterPref({ mode: "bt", name });
  return name;
}

/** Make sure we have a live connection: reuse it, reconnect a known printer, or (last resort) ask again. */
async function ensure(): Promise<void> {
  if (device?.gatt?.connected && char) return;
  if (device) { try { await open(device); return; } catch {} }
  const b = bt();
  if (!b) throw new Error("NO_BT");
  const name = getPrinterPref().name;
  if (b.getDevices) {
    try {
      const known = (await b.getDevices()).find((d) => !name || d.name === name);
      if (known) { await open(known); return; }
    } catch {}
  }
  await choosePrinter(); // still inside the user's click, so the chooser can open
}

export function isConnected() { return !!(device?.gatt?.connected && char); }
export function disconnectPrinter() { try { device?.gatt?.disconnect(); } catch {} device = null; char = null; }

/* ---------- ESC/POS ---------- */
/**
 * Canvas → ESC/POS. Blank rows (margins, line gaps) are sent as a paper-feed command instead of
 * white image rows, which cuts the data — and the print time — roughly in half.
 */
function toEscPos(cv: HTMLCanvasElement): Uint8Array {
  const { width: w, height: h } = cv;
  const px = cv.getContext("2d")!.getImageData(0, 0, w, h).data;
  const bpr = w / 8;
  const rows: Uint8Array[] = [];
  for (let y = 0; y < h; y++) {
    const r = new Uint8Array(bpr);
    for (let bx = 0; bx < bpr; bx++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) {
        const i = (y * w + bx * 8 + bit) * 4;
        if (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114 < 150) byte |= 0x80 >> bit;
      }
      r[bx] = byte;
    }
    rows.push(r);
  }
  const blank = rows.map((r) => r.every((b) => b === 0));
  const out: number[] = [0x1b, 0x40]; // init
  let y = 0;
  while (y < h) {
    if (blank[y]) {
      let n = 0; while (y < h && blank[y] && n < 255) { n++; y++; }
      out.push(0x1b, 0x4a, n); // ESC J n: feed n dots
      continue;
    }
    let end = y; while (end < h && !blank[end] && end - y < 255) end++;
    const n = end - y;
    out.push(0x1d, 0x76, 0x30, 0x00, bpr & 0xff, bpr >> 8, n & 0xff, n >> 8);
    for (let r = y; r < end; r++) for (const b of rows[r]) out.push(b);
    y = end;
  }
  return new Uint8Array(out);
}

let chunkSize = 180;
async function send(data: Uint8Array) {
  const c = char!;
  const noResp = !!(c.properties.writeWithoutResponse && c.writeValueWithoutResponse);
  const write = (d: Uint8Array<ArrayBuffer>) => (noResp ? c.writeValueWithoutResponse!(d) : c.writeValueWithResponse ? c.writeValueWithResponse(d) : c.writeValue(d));
  for (let i = 0; i < data.length; ) {
    const chunk = data.slice(i, i + chunkSize) as Uint8Array<ArrayBuffer>;
    try { await write(chunk); }
    catch (e) { if (chunkSize > 20) { chunkSize = 20; continue; } throw e; } // printer with a small BLE packet size
    i += chunk.length;
    if (noResp) await new Promise((r) => setTimeout(r, 4)); // let the printer's buffer drain
  }
}

export async function printBillBluetooth(bill: BillData, o: PrintOpts) {
  // English: printer's own text font (~1 KB, near-instant). Marathi needs the image (the printer has no Devanagari font).
  if (o.billLang === "en") { await ensure(); await send(billEscText(bill, o)); return; }
  await Promise.all([ensure(), billFontReady()]);
  await send(toEscPos(drawBill(bill, o)));
}

/** Reconnect the remembered printer in the background (no click needed), so the first print starts at once. */
export async function warmUpPrinter() {
  if (getPrinterPref().mode !== "bt" || isConnected()) return;
  const b = bt(); const name = getPrinterPref().name;
  if (!b?.getDevices) return;
  try { const d = (await b.getDevices()).find((x) => !name || x.name === name); if (d) await open(d); } catch {}
}

/**
 * One entry point for every "print" button: Bluetooth printer when chosen on this device, otherwise the browser's print.
 * Returns an error message (Marathi) when Bluetooth printing failed; the caller may then fall back to window.print().
 */
export async function printBill(bill: BillData, o: PrintOpts): Promise<string | null> {
  if (getPrinterPref().mode !== "bt" || !bt()) { window.print(); return null; }
  try { await printBillBluetooth(bill, o); return null; }
  catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (/cancel/i.test(m) || (e as { name?: string })?.name === "NotFoundError") return "प्रिंटर निवडला नाही.";
    if (m === "NO_WRITE") return "हा प्रिंटर ब्लूटूथ (BLE) प्रिंटिंग सपोर्ट करत नाही.";
    return "ब्लूटूथ प्रिंटरशी जोडता आले नाही. प्रिंटर चालू आहे का ते पहा.";
  }
}
