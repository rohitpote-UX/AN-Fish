import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import type { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { getTr } from "@/lib/adminLang";
import { getSession } from "@/lib/session";
import { parseRange } from "@/lib/dateRange";
import { REPORT_LIST, runReport, type Report } from "@/lib/reports";
import { BOOKS, runBook, type BookId } from "@/lib/books";

export const runtime = "nodejs";

/** Excel sheet names: max 31 characters, and none of : \\ / ? * [ ] */
const sheetName = (t: string) => t.replace(/[:\\/?*[\]]/g, "-").slice(0, 31);

export async function GET(req: NextRequest) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (s.role === "counter") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const tr = await getTr(); // the file follows the language chosen in the admin panel
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  // Accounting books (head office only): book_daybook, book_pnl, …
  const book = sp.type?.startsWith("book_") ? BOOKS.find((b) => `book_${b.id}` === sp.type) : undefined;
  const meta = REPORT_LIST.find((r) => r.id === sp.type);
  if ((!meta && !book) || (meta?.headOnly && s.role === "branch_admin")) return NextResponse.json({ error: "Bad report" }, { status: 400 });
  if (book && s.role !== "abnexa" && s.role !== "super_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let range = parseRange(sp);
  if (book && sp.range === "fy") { const t = range.to; const [y, m] = t.split("-").map(Number); range = { from: `${m >= 4 ? y : y - 1}-04-01`, to: t, preset: "custom" }; }
  if (book && sp.range === "lastfy") { const [y, m] = range.to.split("-").map(Number); const fy = m >= 4 ? y : y - 1; range = { from: `${fy - 1}-04-01`, to: `${fy}-03-31`, preset: "custom" }; }
  // A branch admin can only ever export their own branch.
  const branchId = s.role === "branch_admin" ? s.branchId : /^\d+$/.test(sp.branch ?? "") ? Number(sp.branch) : null;
  const report: Report & { extra?: Report[] } = book ? await runBook(book.id as BookId, range.from, range.to, book.id === "balance" ? null : branchId, sp.acc) : await runReport(meta!.id, range, branchId);

  let branchName = tr("सर्व शाखा");
  if (branchId) {
    const [b] = await db().query<RowDataPacket[]>("SELECT name FROM branches WHERE id=?", [branchId]);
    branchName = tr(String(b[0]?.name ?? branchId));
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "AN Fish World";
  const ws = wb.addWorksheet(sheetName(tr(report.title)), { views: [{ state: "frozen", ySplit: 6 }] });
  const n = report.columns.length;
  const navy = "FF071D2B";

  ws.mergeCells(1, 1, 1, n); ws.getCell(1, 1).value = "AN FISH WORLD"; ws.getCell(1, 1).font = { bold: true, size: 18, color: { argb: "FF0EA5A0" } };
  ws.mergeCells(2, 1, 2, n); ws.getCell(2, 1).value = tr(report.title); ws.getCell(2, 1).font = { bold: true, size: 14 };
  ws.mergeCells(3, 1, 3, n); ws.getCell(3, 1).value = tr("कालावधी: {0} ते {1}", range.from, range.to);
  ws.mergeCells(4, 1, 4, n); ws.getCell(4, 1).value = `${tr("शाखा:")} ${branchName}`;
  ws.mergeCells(5, 1, 5, n); ws.getCell(5, 1).value = `${tr("तयार केले:")} ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`;
  ws.getCell(5, 1).font = { color: { argb: "FF7A8794" }, italic: true };

  const head = ws.getRow(6);
  report.columns.forEach((c, i) => {
    const cell = head.getCell(i + 1);
    cell.value = tr(c.label);
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } };
    cell.alignment = { vertical: "middle", horizontal: c.kind === "text" || c.kind === "date" ? "left" : "right", wrapText: true };
  });
  head.height = 24;

  const fmt = { kg: "#,##0.00", inr: '"₹"#,##0', int: "0", text: "@", date: "@" } as const;
  const addRow = (data: Record<string, string | number | null>, bold = false) => {
    const row = ws.addRow(report.columns.map((c) => tr(data[c.key] ?? null)));
    report.columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      if (c.kind === "kg" || c.kind === "inr" || c.kind === "int") { cell.numFmt = fmt[c.kind]; cell.alignment = { horizontal: "right" }; }
      if (bold) { cell.font = { bold: true }; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F4F3" } }; }
    });
  };
  report.rows.forEach((r) => addRow(r, ["head", "sub", "sub2", "total", "grand"].includes(String(r._style ?? ""))));
  if (report.totals) addRow(report.totals, true);

  report.columns.forEach((c, i) => {
    const maxLen = Math.max(tr(c.label).length, ...report.rows.slice(0, 200).map((r) => String(r[c.key] ?? "").length));
    ws.getColumn(i + 1).width = Math.min(48, Math.max(12, maxLen + 3));
  });
  ws.autoFilter = { from: { row: 6, column: 1 }, to: { row: 6, column: n } };

  // extra tables (e.g. profit per fish) on their own sheets
  for (const x of report.extra ?? []) {
    const xs = wb.addWorksheet(sheetName(tr(x.title)));
    const h = xs.addRow(x.columns.map((c) => tr(c.label)));
    h.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: navy } }; });
    const put = (d: Record<string, string | number | null>, bold = false) => { const row = xs.addRow(x.columns.map((c) => tr(d[c.key] ?? null))); x.columns.forEach((c, i) => { const cell = row.getCell(i + 1); if (c.kind === "kg" || c.kind === "inr" || c.kind === "int") cell.numFmt = fmt[c.kind]; if (bold) cell.font = { bold: true }; }); };
    x.rows.forEach((r) => put(r, String(r._style ?? "") === "sub"));
    if (x.totals) put(x.totals, true);
    x.columns.forEach((_, i) => { xs.getColumn(i + 1).width = 16; });
  }

  // Summary on a second sheet
  const sm = wb.addWorksheet(tr("सारांश"));
  sm.addRow(["AN FISH WORLD — " + tr(report.title)]).font = { bold: true, size: 14 };
  sm.addRow([tr("कालावधी: {0} ते {1}", range.from, range.to), `${tr("शाखा:")} ${branchName}`]);
  sm.addRow([]);
  report.summary.forEach((x) => { const r = sm.addRow([tr(x.label), tr(x.value)]); r.getCell(1).font = { bold: true }; });
  sm.getColumn(1).width = 30; sm.getColumn(2).width = 24;

  const buf = await wb.xlsx.writeBuffer();
  const file = `AN-Fish_${report.id}_${range.from}_${range.to}.xlsx`;
  return new NextResponse(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}
