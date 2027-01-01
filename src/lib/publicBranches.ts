import "server-only";
import { cache } from "react";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { BRANCH_GEO } from "@/data/branchGeo";
import { DISTRICTS, projectLonLat } from "@/data/maharashtraMap";
import { PLACEHOLDERS } from "@/data/placeholders";
import { STATIC_BRANCHES, applyOverlay, type BranchOverlay } from "@/lib/branchList";
import type { Branch } from "@/types";

/** District that contains the pin (ray casting on the district outlines), or undefined. */
function districtOf(lat: number, lng: number) {
  const { x, y } = projectLonLat(lng, lat);
  return DISTRICTS.find((d) => {
    let inside = false;
    for (const ring of d.d.split("M").filter(Boolean)) {
      const n = (ring.match(/-?\d+\.?\d*/g) ?? []).map(Number);
      for (let i = 0, j = n.length - 2; i + 1 < n.length; j = i, i += 2) {
        if (n[i + 1] > y !== n[j + 1] > y && x < ((n[j] - n[i]) * (y - n[i + 1])) / (n[j + 1] - n[i + 1]) + n[i]) inside = !inside;
      }
    }
    return inside;
  });
}

const BRAND = /^(ए एन फिश वर्ल्ड|AN Fish World)\s*[—–-]\s*/i;
const mapsSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

function toBranch(r: RowDataPacket): Branch {
  const base = STATIC_BRANCHES.find((b) => b.slug === r.slug);
  const name = String(r.name).trim();
  const address = String(r.address ?? "").trim();
  const hours = String(r.open_time ?? "").trim();
  const pin = r.lat !== null && r.lng !== null ? { lat: Number(r.lat), lng: Number(r.lng) } : null;

  if (base) {
    const approx = BRANCH_GEO[base.slug];
    // The seeded pins are only approximate, so directions use the pin once someone has really placed it.
    const placed = pin && !(approx && approx.lat === pin.lat && approx.lng === pin.lng);
    // Old rows hold the website's timings cut at 40 characters: those are not an edit.
    const newHours = hours && !base.hoursMr.startsWith(hours);
    return {
      ...base,
      nameMr: name || base.nameMr,
      addressMr: address || base.addressMr,
      ...(newHours ? { hoursMr: hours, hoursEn: hours } : {}),
      ...(pin ?? {}),
      ...(placed ? { googleMapsUrl: mapsSearch(`${pin.lat},${pin.lng}`) } : {}),
    };
  }

  const short = name.replace(BRAND, "");
  const latin = /^[\x20-\x7E]+$/.test(short);
  const slugName = String(r.slug).split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const d = pin ? districtOf(pin.lat, pin.lng) : undefined;
  return {
    id: `db-${r.id}`,
    slug: String(r.slug),
    nameMr: `ए एन फिश वर्ल्ड — ${short}`,
    nameEn: `AN Fish World — ${latin ? short : slugName}`,
    villageNameMr: short,
    ...(d ? { districtMr: `जि. ${d.mr}`, districtEn: `${d.en} Dist.` } : {}),
    type: "store",
    addressMr: address || short,
    addressEn: address || (latin ? short : slugName),
    phone: PLACEHOLDERS.CONTACT_PHONE,
    hoursMr: hours || "वेळेसाठी कॉल करा",
    hoursEn: hours || "Call for timings",
    landmarkMr: "",
    landmarkEn: "",
    googleMapsUrl: mapsSearch(pin ? `${pin.lat},${pin.lng}` : address || `AN Fish World ${slugName}`),
    image: "/media/gallery/cutting-mastery.webp",
    ...(pin ?? {}),
  };
}

/** Admin changes for this request; null when the database cannot be reached. */
const loadOverlay = cache(async (): Promise<BranchOverlay | null> => {
  try {
    const [rows] = await db().query<RowDataPacket[]>("SELECT id, slug, name, address, lat, lng, open_time, is_active FROM branches ORDER BY id");
    return { items: rows.filter((r) => r.is_active).map(toBranch), hidden: rows.filter((r) => !r.is_active).map((r) => String(r.slug)) };
  } catch {
    return null;
  }
});

/** For the client provider. Without a database the website shows its built-in store list. */
export const getBranchOverlay = async (): Promise<BranchOverlay> => (await loadOverlay()) ?? { items: [], hidden: [] };

/** Every store the public website shows: built-in list + what the admin panel added, changed or closed. */
export const getPublicBranches = async (): Promise<Branch[]> => applyOverlay(await getBranchOverlay());

/** One store by slug. Throws when a store that only the database knows cannot be looked up, so the last good page is kept. */
export async function getPublicBranch(slug: string): Promise<Branch | undefined> {
  const found = (await getPublicBranches()).find((b) => b.slug === slug);
  if (!found && (await loadOverlay()) === null) throw new Error("Branch list unavailable");
  return found;
}
