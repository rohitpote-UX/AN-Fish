import { getTr } from "@/lib/adminLang";
import { requireSuper } from "@/lib/adminAuth";
import { getKhajurSettings, loadKhajurProducts } from "@/lib/khajur";
import { getPickup } from "@/lib/khajurCourier";
import { sfxOn, sfxTest } from "@/lib/shadowfax";
import { KhajurPickupForm, KhajurProducts, KhajurSettingsForm } from "../KhajurClient";

/** Head office only: the khajur (dates) range shown on the website, and the online-order settings. */
export default async function KhajurProductsPage() {
  const tr = await getTr();
  await requireSuper();
  const [products, settings, pickup] = await Promise.all([loadKhajurProducts(false), getKhajurSettings(), getPickup()]);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("🌴 खजूर उत्पादने")}</h1>
        <p className="text-sm text-[#7A8794]">{tr("इथे जोडलेले खजूर वेबसाइटच्या «खजूर» पानावर लगेच दिसतात. फक्त मुख्य कार्यालय (सुपर अ‍ॅडमिन) बदल करू शकते.")}</p>
      </div>
      <section className="space-y-2"><h2 className="text-lg font-bold">{tr("ऑनलाइन ऑर्डर सेटिंग्ज")}</h2><KhajurSettingsForm s={settings} /></section>
      <section className="space-y-2"><h2 className="text-lg font-bold">{tr("Shadowfax: पार्सल कुठून उचलायचे")}</h2><KhajurPickupForm p={pickup} on={sfxOn()} test={sfxTest()} /></section>
      <section className="space-y-3"><KhajurProducts products={products} /></section>
    </div>
  );
}
