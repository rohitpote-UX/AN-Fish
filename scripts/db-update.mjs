// Small database additions made after the first install. Safe to run again: nothing is deleted or overwritten.
//
//   npm run db:update
//
// (db-init.mjs runs the same list, so a brand-new database does not need this.)
import mysql from "mysql2/promise";
import { pathToFileURL } from "node:url";

export const UPDATES = [
  // The month's fee when it was paid, so part payments show what is left. NULL (older rows) = settled in full.
  `ALTER TABLE branch_payments ADD COLUMN IF NOT EXISTS month_fee DECIMAL(10,2) NULL AFTER amount`,
];

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "anfish",
    ssl: process.env.DB_SSL === "1" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
  });
  for (const sql of UPDATES) await conn.query(sql);
  console.log("OK: database is up to date.");
  await conn.end();
}
