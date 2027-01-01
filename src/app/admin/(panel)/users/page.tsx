import { getTr } from "@/lib/adminLang";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { requireSuper } from "@/lib/adminAuth";
import { NewUserForm, UserActions } from "./UserForms";
import { ListSearch } from "@/components/admin/ListSearch";

const ROLE: Record<string, { t: string; cls: string }> = {
  branch_admin: { t: "मॅनेजर", cls: "bg-sky-100 text-sky-800" },
  counter: { t: "कॅशियर", cls: "bg-orange-100 text-orange-800" },
};

const isDemo = (id: string) => /@anfish\.test$/i.test(String(id));

export default async function UsersPage() {
  const tr = await getTr();
  await requireSuper();
  const [users] = await db().query<RowDataPacket[]>(
    `SELECT u.id, u.login_id, u.name, u.role, u.is_active, b.name AS branch FROM users u LEFT JOIN branches b ON b.id=u.branch_id
     WHERE u.role IN ('branch_admin','counter') ORDER BY b.id, u.role, u.id`);
  const [branches] = await db().query<RowDataPacket[]>("SELECT id, name FROM branches WHERE is_active=1 ORDER BY id");
  const short = (n: string) => String(n ?? "").replace(/^ए एन फिश वर्ल्ड\s*—\s*/, "");
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">{tr("वापरकर्ते")}</h1>
        <p className="text-sm text-[#7A8794]">{tr("प्रत्येक शाखेचे मॅनेजर आणि कॅशियर. मॅनेजर शाखेचा स्टॉक, भाव, ऑर्डर्स आणि रिपोर्ट्स पाहतो; कॅशियर फक्त बिलिंग करतो. सुपर अ‍ॅडमिन खाती Abnexa व्यवस्थापित करते.")}</p>
      </div>
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#172B3A]/8">
        <h2 className="mb-4 text-lg font-bold">{tr("नवीन वापरकर्ता")}</h2>
        <NewUserForm branches={branches.map((b) => ({ id: b.id, name: short(b.name) }))} />
      </section>
      <ListSearch target="user-list" placeholder={tr("नाव, लॉगिन किंवा शाखा शोधा…")} />
      <div id="user-list">
        {/* phones: one card per user */}
        <ul className="space-y-3 md:hidden">
          {users.map((u) => (
            <li key={u.id} data-s={`${u.name} ${u.login_id} ${short(u.branch)} ${tr(short(u.branch))}`} className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#172B3A]/8 ${u.is_active ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold leading-tight">{tr(u.name)}</p>
                  <p className="mt-0.5 break-all text-sm text-[#172B3A]/70">{u.login_id}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ROLE[u.role].cls}`}>{tr(ROLE[u.role].t)}</span>
                  {isDemo(u.login_id) && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700">{tr("डेमो")}</span>}
                </div>
              </div>
              <p className="mt-2 text-sm font-semibold text-[#7A8794]">{tr(short(u.branch))} · {u.is_active ? tr("सुरू") : <span className="font-bold text-red-600">{tr("बंद")}</span>}</p>
              <div className="mt-3 border-t border-[#172B3A]/8 pt-3"><UserActions id={u.id} active={!!u.is_active} /></div>
            </li>
          ))}
        </ul>
        {/* laptops: table */}
        <section className="hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#172B3A]/8 md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="bg-[#F5F7FA] text-xs font-semibold text-[#7A8794]"><th className="px-4 py-3">{tr("नाव")}</th><th>{tr("लॉगिन आयडी")}</th><th>{tr("शाखा")}</th><th>{tr("भूमिका")}</th><th>{tr("स्थिती")}</th><th /></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} data-s={`${u.name} ${u.login_id} ${short(u.branch)} ${tr(short(u.branch))}`} className={`border-t border-[#172B3A]/8 ${u.is_active ? "" : "opacity-55"}`}>
                    <td className="px-4 py-3 font-bold">{tr(u.name)}</td>
                    <td className="break-all pr-2 text-[#172B3A]/80">{u.login_id} {isDemo(u.login_id) && <span className="ml-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700">{tr("डेमो")}</span>}</td>
                    <td>{tr(short(u.branch))}</td>
                    <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ROLE[u.role].cls}`}>{tr(ROLE[u.role].t)}</span></td>
                    <td>{u.is_active ? tr("सुरू") : <span className="font-bold text-red-600">{tr("बंद")}</span>}</td>
                    <td className="px-3"><UserActions id={u.id} active={!!u.is_active} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
