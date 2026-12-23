// Creates the database tables and the Abnexa super-admin. Safe to re-run.
// Usage: node --env-file=.env.local scripts/db-init.mjs
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { UPDATES } from "./db-update.mjs";

const name = process.env.DB_NAME || "anfish";
const conn = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  multipleStatements: true,
});
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
await conn.changeUser({ database: name });

await conn.query(`
CREATE TABLE IF NOT EXISTS branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  address VARCHAR(400) NULL,
  lat DECIMAL(9,6) NULL,
  lng DECIMAL(9,6) NULL,
  whatsapp VARCHAR(20) NULL,
  open_time VARCHAR(40) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  login_id VARCHAR(160) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('abnexa','super_admin','branch_admin') NOT NULL,
  branch_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS fish_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_mr VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NOT NULL,
  category VARCHAR(30) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
-- One row per branch + fish + day. sold = opening + added - closing.
CREATE TABLE IF NOT EXISTS stock_days (
  branch_id INT NOT NULL,
  fish_id INT NOT NULL,
  day DATE NOT NULL,
  price_per_kg DECIMAL(8,2) NOT NULL DEFAULT 0,
  opening_kg DECIMAL(8,2) NOT NULL DEFAULT 0,
  added_kg DECIMAL(8,2) NOT NULL DEFAULT 0,
  closing_kg DECIMAL(8,2) NULL,
  sold_out TINYINT(1) NOT NULL DEFAULT 0,
  updated_by INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (branch_id, fish_id, day),
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS orders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(15) NOT NULL,
  note VARCHAR(300) NULL,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  status ENUM('new','confirmed','ready','completed','cancelled') NOT NULL DEFAULT 'new',
  handled_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_branch_day (branch_id, created_at),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  fish_id INT NOT NULL,
  fish_name VARCHAR(160) NOT NULL,
  qty_kg DECIMAL(6,2) NOT NULL,
  price_per_kg DECIMAL(8,2) NOT NULL,
  cut VARCHAR(80) NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
`);

// Upgrades for databases created before billing existed (safe to re-run).
await conn.query(`ALTER TABLE users MODIFY role ENUM('abnexa','super_admin','branch_admin','counter') NOT NULL`);
await conn.query(`ALTER TABLE branches ADD COLUMN IF NOT EXISTS monthly_fee DECIMAL(10,2) NOT NULL DEFAULT 0`);
await conn.query(`
CREATE TABLE IF NOT EXISTS branch_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  month CHAR(7) NOT NULL,            -- YYYY-MM the payment is for
  amount DECIMAL(10,2) NOT NULL,
  paid_on DATE NOT NULL,
  method VARCHAR(40) NULL,
  note VARCHAR(200) NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_branch_month (branch_id, month),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
`);

await conn.query(`
CREATE TABLE IF NOT EXISTS wastage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  fish_id INT NOT NULL,
  day DATE NOT NULL,
  qty_kg DECIMAL(8,2) NOT NULL,
  reason ENUM('spoilage','cleaning_loss','damaged','quality_rejection','other') NOT NULL,
  cost_per_kg DECIMAL(8,2) NOT NULL DEFAULT 0,
  note VARCHAR(300) NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_w (branch_id, day),
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
-- Audit trail of every stock / price change.
CREATE TABLE IF NOT EXISTS stock_movements (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  fish_id INT NOT NULL,
  day DATE NOT NULL,
  kind ENUM('opening','arrival','wastage','wastage_removed','closing','price') NOT NULL,
  prev_value DECIMAL(10,2) NULL,
  new_value DECIMAL(10,2) NULL,
  reason VARCHAR(200) NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_m_branch (branch_id, created_at),
  INDEX idx_m_day (day),
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
`);

await conn.query(`
CREATE TABLE IF NOT EXISTS order_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  status ENUM('new','confirmed','ready','completed','cancelled') NOT NULL,
  by_user INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_oe (order_id),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- Existing orders get their first event so every order has a history.
INSERT INTO order_events (order_id, status, by_user, created_at)
  SELECT o.id, 'new', NULL, o.created_at FROM orders o WHERE NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id=o.id);
`);

await conn.query(`
CREATE TABLE IF NOT EXISTS bills (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  bill_day DATE NOT NULL,
  bill_no INT NOT NULL,                  -- running number per branch per day
  subtotal DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  payment_mode ENUM('cash','upi','other') NOT NULL DEFAULT 'cash',
  customer_name VARCHAR(120) NULL,
  customer_phone VARCHAR(15) NULL,
  is_void TINYINT(1) NOT NULL DEFAULT 0,
  void_reason VARCHAR(200) NULL,
  voided_by INT NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_bill (branch_id, bill_day, bill_no),
  INDEX idx_bill_day (branch_id, bill_day),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS bill_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  bill_id BIGINT NOT NULL,
  fish_id INT NOT NULL,
  fish_name VARCHAR(160) NOT NULL,
  qty_kg DECIMAL(8,3) NOT NULL,
  price_per_kg DECIMAL(8,2) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  cut VARCHAR(80) NULL,
  INDEX idx_bi_fish (fish_id),
  FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
ALTER TABLE stock_movements MODIFY kind ENUM('opening','arrival','wastage','wastage_removed','closing','price','sale','sale_void') NOT NULL;
`);

await conn.query(`
CREATE TABLE IF NOT EXISTS branch_settings (
  branch_id INT PRIMARY KEY,
  paper_mm TINYINT NOT NULL DEFAULT 80,          -- thermal paper width: 58 or 80
  auto_print TINYINT(1) NOT NULL DEFAULT 0,      -- open the print dialog as soon as a bill is made
  header_extra VARCHAR(120) NULL,                -- extra line under the address (e.g. licence / GST number, entered by the owner)
  footer_text VARCHAR(120) NOT NULL DEFAULT 'धन्यवाद! पुन्हा भेट द्या.',
  updated_by INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
`);

await conn.query(`
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  name_mr VARCHAR(80) NOT NULL,
  name_en VARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;
INSERT IGNORE INTO categories (slug, name_mr, name_en, sort_order) VALUES
  ('sea', 'सागरी मासे', 'Sea fish', 1), ('river', 'नदीतील मासे', 'River fish', 2), ('shellfish', 'कोळंबी / खेकडा', 'Prawns & crabs', 3);
ALTER TABLE fish_items ADD COLUMN IF NOT EXISTS image_url VARCHAR(300) NULL;
-- branch_id NULL = company-wide expense
CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NULL,
  day DATE NOT NULL,
  category ENUM('transport','ice_packaging','staff','electricity','rent','maintenance','other') NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_mode ENUM('cash','upi','bank','other') NOT NULL DEFAULT 'cash',
  note VARCHAR(200) NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exp (branch_id, day),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
`);

await conn.query(`
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS low_stock_kg DECIMAL(6,2) NOT NULL DEFAULT 3;
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS bill_lang ENUM('mr','en','both') NOT NULL DEFAULT 'both';   -- language printed on the bill
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS bill_address VARCHAR(80) NULL;  -- short address printed on the bill (empty = shortened automatically)
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS footer_en VARCHAR(120) NOT NULL DEFAULT 'Thank you! Visit again.';
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS margin_top_mm TINYINT NOT NULL DEFAULT 2;      -- blank paper before the bill
ALTER TABLE branch_settings ADD COLUMN IF NOT EXISTS margin_bottom_mm TINYINT NOT NULL DEFAULT 12;  -- blank paper after the bill (so it clears the tear bar)

CREATE TABLE IF NOT EXISTS suppliers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  phone VARCHAR(20) NULL,
  address VARCHAR(300) NULL,
  supplier_type VARCHAR(60) NULL,            -- e.g. harbour, farm, wholesaler
  payment_terms VARCHAR(120) NULL,
  opening_balance DECIMAL(12,2) NOT NULL DEFAULT 0,   -- amount already owed to the supplier when entered
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS purchases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  supplier_id INT NULL,
  day DATE NOT NULL,
  source VARCHAR(120) NULL,                  -- harbour / market the fish came from
  items_total DECIMAL(12,2) NOT NULL,
  transport DECIMAL(10,2) NOT NULL DEFAULT 0,
  other_charges DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL,
  payment_mode ENUM('cash','upi','bank','credit') NOT NULL DEFAULT 'cash',
  paid DECIMAL(12,2) NOT NULL DEFAULT 0,
  note VARCHAR(200) NULL,
  status ENUM('received','cancelled') NOT NULL DEFAULT 'received',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pur (branch_id, day),
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS purchase_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purchase_id INT NOT NULL,
  fish_id INT NOT NULL,
  qty_kg DECIMAL(8,2) NOT NULL,
  rate_per_kg DECIMAL(8,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS supplier_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  supplier_id INT NOT NULL,
  branch_id INT NULL,
  day DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_mode ENUM('cash','upi','bank','other') NOT NULL DEFAULT 'cash',
  note VARCHAR(200) NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS cash_closings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  day DATE NOT NULL,
  opening_cash DECIMAL(12,2) NOT NULL DEFAULT 0,
  cash_sales DECIMAL(12,2) NOT NULL DEFAULT 0,        -- snapshot of cash bills at closing time
  upi_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  other_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  cash_expenses DECIMAL(12,2) NOT NULL DEFAULT 0,
  cash_purchases DECIMAL(12,2) NOT NULL DEFAULT 0,
  expected_cash DECIMAL(12,2) NOT NULL,
  counted_cash DECIMAL(12,2) NOT NULL,
  difference DECIMAL(12,2) NOT NULL,                  -- counted − expected (negative = short)
  note VARCHAR(200) NULL,
  closed_by INT NULL,
  closed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_close (branch_id, day),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NULL,
  job_title VARCHAR(60) NULL,
  monthly_salary DECIMAL(10,2) NOT NULL DEFAULT 0,
  joined_on DATE NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS staff_attendance (
  staff_id INT NOT NULL,
  day DATE NOT NULL,
  status ENUM('present','half','absent','leave') NOT NULL,
  marked_by INT NULL,
  PRIMARY KEY (staff_id, day),
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
) ENGINE=InnoDB;
`);

await conn.query(`
-- Salary / advance (उचल) / bonus paid to staff. Each payment also creates a "staff" expense (expense_id) so cash closing and expense reports stay right.
CREATE TABLE IF NOT EXISTS staff_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  branch_id INT NOT NULL,
  day DATE NOT NULL,                                    -- date the money was given
  kind ENUM('salary','advance','bonus') NOT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,              -- cash / money actually handed over
  for_month CHAR(7) NULL,                               -- YYYY-MM, for salary
  advance_recovered DECIMAL(10,2) NOT NULL DEFAULT 0,   -- part of an earlier advance deducted from this salary
  payment_mode ENUM('cash','upi','bank') NOT NULL DEFAULT 'cash',
  note VARCHAR(200) NULL,
  expense_id INT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sp (staff_id, day),
  FOREIGN KEY (staff_id) REFERENCES staff(id),
  FOREIGN KEY (branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
`);

await conn.query(`
-- Branch-to-branch stock transfer. stock_days.transfer_kg is the net kg moved that day (+ received, − sent),
-- kept apart from added_kg (arrivals) so transfers are never counted as purchases or as sales.
ALTER TABLE stock_days ADD COLUMN IF NOT EXISTS transfer_kg DECIMAL(8,2) NOT NULL DEFAULT 0 AFTER added_kg;
ALTER TABLE stock_movements MODIFY kind ENUM('opening','arrival','wastage','wastage_removed','closing','price','sale','sale_void','transfer_out','transfer_in') NOT NULL;
CREATE TABLE IF NOT EXISTS stock_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_branch_id INT NOT NULL,
  to_branch_id INT NOT NULL,
  sent_day DATE NOT NULL,
  status ENUM('in_transit','received','cancelled') NOT NULL DEFAULT 'in_transit',
  note VARCHAR(200) NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  received_day DATE NULL,
  received_by INT NULL,
  received_at TIMESTAMP NULL,
  INDEX idx_tr_from (from_branch_id, sent_day),
  INDEX idx_tr_to (to_branch_id, status),
  FOREIGN KEY (from_branch_id) REFERENCES branches(id),
  FOREIGN KEY (to_branch_id) REFERENCES branches(id)
) ENGINE=InnoDB;
-- One photo per fish, shared by every branch and the website. Kept in the database so it works on any host.
CREATE TABLE IF NOT EXISTS fish_images (
  fish_id INT PRIMARY KEY,
  mime VARCHAR(40) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  updated_by INT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS stock_transfer_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transfer_id INT NOT NULL,
  fish_id INT NOT NULL,
  qty_kg DECIMAL(8,2) NOT NULL,
  FOREIGN KEY (transfer_id) REFERENCES stock_transfers(id) ON DELETE CASCADE,
  FOREIGN KEY (fish_id) REFERENCES fish_items(id)
) ENGINE=InnoDB;
`);

await conn.query(`
-- Counter payment is collected after the bill is printed, and can be split: part cash, rest UPI.
-- payment_mode: cash | upi | split | unpaid (other = old bills). Amounts per mode are stored so reports never guess.
ALTER TABLE bills MODIFY payment_mode ENUM('cash','upi','other','split','unpaid') NOT NULL DEFAULT 'unpaid';
ALTER TABLE bills ADD COLUMN IF NOT EXISTS cash_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER payment_mode;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS upi_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER cash_amount;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS other_amount DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER upi_amount;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP NULL AFTER other_amount;
ALTER TABLE bills ADD COLUMN IF NOT EXISTS paid_by INT NULL AFTER paid_at;
-- bills made before this change were paid in one mode when created
UPDATE bills SET cash_amount=IF(payment_mode='cash',total,0), upi_amount=IF(payment_mode='upi',total,0), other_amount=IF(payment_mode='other',total,0), paid_at=created_at
  WHERE paid_at IS NULL AND payment_mode IN ('cash','upi','other');
`);

await conn.query(`
-- खजूर (dates): a separate head-office business with its own products, online home-delivery orders and accounts.
CREATE TABLE IF NOT EXISTS khajur_products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name_mr VARCHAR(160) NOT NULL,
  name_en VARCHAR(160) NOT NULL,
  origin VARCHAR(80) NULL,                    -- e.g. सौदी अरेबिया / इराण
  description VARCHAR(300) NULL,
  unit_label VARCHAR(40) NOT NULL DEFAULT '1 kg',
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  mrp DECIMAL(10,2) NULL,
  stock_qty INT NULL,                         -- NULL = not tracked
  image_url VARCHAR(300) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS khajur_images (
  product_id INT PRIMARY KEY,
  mime VARCHAR(40) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES khajur_products(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS khajur_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(15) NOT NULL,
  address VARCHAR(400) NOT NULL,
  area VARCHAR(120) NULL,
  note VARCHAR(300) NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  delivery_charge DECIMAL(10,2) NOT NULL DEFAULT 0,
  total DECIMAL(10,2) NOT NULL,
  status ENUM('new','confirmed','out_for_delivery','delivered','cancelled') NOT NULL DEFAULT 'new',
  payment_mode ENUM('cod','upi','cash') NOT NULL DEFAULT 'cod',
  paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  paid_at TIMESTAMP NULL,
  cancel_reason VARCHAR(200) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  delivered_at TIMESTAMP NULL,
  INDEX idx_ko_status (status, created_at)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS khajur_order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  name VARCHAR(160) NOT NULL,
  unit_label VARCHAR(40) NOT NULL,
  qty INT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES khajur_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES khajur_products(id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS khajur_settings (
  id TINYINT PRIMARY KEY,
  whatsapp VARCHAR(20) NOT NULL DEFAULT '918180053033',
  delivery_charge DECIMAL(8,2) NOT NULL DEFAULT 0,
  free_above DECIMAL(10,2) NULL,              -- free delivery when the order is at least this much
  delivery_note VARCHAR(200) NULL,
  is_open TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;
INSERT IGNORE INTO khajur_settings (id) VALUES (1);
`);

await conn.query(`
-- Accounts (हिशोब वह्या). Day-to-day entries are derived automatically from bills, purchases, expenses, etc.
-- These tables only hold what the shop software does not record by itself: opening balances, bank deposits,
-- owner's capital / drawings, bank charges, loans… (manual vouchers) and any extra accounts.
CREATE TABLE IF NOT EXISTS acc_accounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  grp ENUM('asset','liability','equity','income','expense') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS acc_vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  day DATE NOT NULL,
  kind VARCHAR(30) NOT NULL,             -- opening | contra | capital | drawings | payment | receipt | journal
  branch_id INT NULL,
  narration VARCHAR(250) NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_av_day (day)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS acc_voucher_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT NOT NULL,
  account VARCHAR(60) NOT NULL,          -- account code, e.g. cash:1, bank, supplier:4, capital, c:7
  debit DECIMAL(14,2) NOT NULL DEFAULT 0,
  credit DECIMAL(14,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (voucher_id) REFERENCES acc_vouchers(id) ON DELETE CASCADE
) ENGINE=InnoDB;
`);

for (const sql of UPDATES) await conn.query(sql);

// Fish list: read from the website's own catalogue so names stay identical.
const species = readFileSync("src/data/species.ts", "utf8");
const fishRe = /slug:\s*"([^"]+)",\s*nameMr:\s*"([^"]+)",\s*nameEn:\s*"([^"]+)",\s*category:\s*"([^"]+)"/g;
let order = 0;
for (const m of species.matchAll(fishRe)) {
  await conn.query(
    `INSERT INTO fish_items (slug, name_mr, name_en, category, sort_order) VALUES (?,?,?,?,?)
     ON DUPLICATE KEY UPDATE name_mr=VALUES(name_mr), name_en=VALUES(name_en), category=VALUES(category)`,
    [m[1], m[2], m[3], m[4], order++],
  );
}

const loginId = (process.env.SUPERADMIN_LOGIN || "9689030301").toLowerCase();
const password = process.env.SUPERADMIN_PASSWORD;
if (!password) throw new Error("Set SUPERADMIN_PASSWORD in .env.local first");
const hash = await bcrypt.hash(password, 12);
await conn.query(
  `INSERT INTO users (login_id, name, password_hash, role) VALUES (?, 'Abnexa', ?, 'abnexa')
   ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), name = 'Abnexa', role = 'abnexa'`,
  [loginId, hash],
);
// --demo: create 3 demo branches, each with its own admin login (passwords printed once).
if (process.argv.includes("--demo")) {
  const src = readFileSync("src/data/branches.ts", "utf8");
  const geo = readFileSync("src/data/branchGeo.ts", "utf8");
  const wa = (process.env.DEMO_WHATSAPP || "918180053033");
  const bRe = /slug:\s*"([^"]+)",\s*nameMr:\s*"([^"]+)"[\s\S]*?addressMr:\s*"([^"]+)"[\s\S]*?hoursMr:\s*"([^"]+)"/g;
  const demo = ["karad-hq", "karad-kolhapur-naka", "satara-guruwar-peth"];
  for (const m of src.matchAll(bRe)) {
    if (!demo.includes(m[1])) continue;
    const g = geo.match(new RegExp(`"?${m[1]}"?:\\s*\\{\\s*lat:\\s*([\\d.]+),\\s*lng:\\s*([\\d.]+)`));
    await conn.query(
      `INSERT IGNORE INTO branches (slug, name, address, lat, lng, whatsapp, open_time) VALUES (?,?,?,?,?,?,?)`,
      [m[1], m[2], m[3], g?.[1] ?? null, g?.[2] ?? null, wa, m[4]],
    );
    const [[b]] = await conn.query("SELECT id FROM branches WHERE slug=?", [m[1]]);
    const login = `demo-${m[1]}@anfish.test`;
    const [[exists]] = await conn.query("SELECT id FROM users WHERE login_id=?", [login]);
    if (!exists) {
      const pw = randomBytes(7).toString("base64url");
      await conn.query(
        "INSERT INTO users (login_id, name, password_hash, role, branch_id) VALUES (?,?,?,'branch_admin',?)",
        [login, m[2], await bcrypt.hash(pw, 12), b.id],
      );
      console.log(`DEMO LOGIN  ${login}  /  ${pw}   (${m[1]})`);
    }
  }
}
if (process.argv.includes("--demo")) {
  // one counter (billing) login per demo branch
  const [bs] = await conn.query("SELECT id, slug FROM branches");
  for (const b of bs) {
    const login = `demo-counter-${b.slug}@anfish.test`;
    const [[ex]] = await conn.query("SELECT id FROM users WHERE login_id=?", [login]);
    if (!ex) {
      const pw = randomBytes(7).toString("base64url");
      await conn.query("INSERT INTO users (login_id, name, password_hash, role, branch_id) VALUES (?, 'Counter', ?, 'counter', ?)", [login, await bcrypt.hash(pw, 12), b.id]);
      console.log(`DEMO COUNTER LOGIN  ${login}  /  ${pw}`);
    }
  }
}
if (process.argv.includes("--demo")) {
  const login = "demo-head@anfish.test";
  const [[ex]] = await conn.query("SELECT id FROM users WHERE login_id=?", [login]);
  if (!ex) {
    const pw = randomBytes(7).toString("base64url");
    await conn.query("INSERT INTO users (login_id, name, password_hash, role) VALUES (?, 'AN Fish World (Head)', ?, 'super_admin')", [login, await bcrypt.hash(pw, 12)]);
    console.log(`DEMO HEAD (super admin) LOGIN  ${login}  /  ${pw}`);
  }
}
console.log(`OK: database "${name}" ready. Super admin login id: ${loginId}`);
await conn.end();
