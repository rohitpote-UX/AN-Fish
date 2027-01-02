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
  // Khajur home delivery and Shadowfax courier (the app also adds these itself, see src/lib/khajurColumns.ts).
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS pincode CHAR(6) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS city VARCHAR(50) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_ref VARCHAR(60) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_awb VARCHAR(30) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_status VARCHAR(60) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_text VARCHAR(160) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_at DATETIME NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_track_url VARCHAR(300) NULL`,
  `ALTER TABLE khajur_orders ADD COLUMN IF NOT EXISTS sfx_test TINYINT(1) NOT NULL DEFAULT 0`,
  `ALTER TABLE khajur_products ADD COLUMN IF NOT EXISTS pack_weight_g INT NULL`,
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
