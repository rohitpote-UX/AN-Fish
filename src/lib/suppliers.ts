/** Is there an «opening balance» voucher for this supplier? Then it replaces the opening balance typed on the supplier (same rule as the books). */
export const HAS_OPENING_VOUCHER = `EXISTS (SELECT 1 FROM acc_voucher_lines l JOIN acc_vouchers v ON v.id=l.voucher_id WHERE v.is_deleted=0 AND v.kind='opening' AND l.account=CONCAT('supplier:', s.id))`;

/**
 * What we still owe a supplier, the same figure as in the books: opening balance + received purchases − paid at purchase
 * − later payments ± vouchers entered in «हिशोब वह्या». (alias `s` = suppliers)
 */
export const OUTSTANDING_SQL = `IF(${HAS_OPENING_VOUCHER}, 0, s.opening_balance)
  + COALESCE((SELECT SUM(p.total - IF(p.payment_mode='credit', 0, p.paid)) FROM purchases p WHERE p.supplier_id=s.id AND p.status='received'),0)
  - COALESCE((SELECT SUM(sp.amount) FROM supplier_payments sp WHERE sp.supplier_id=s.id),0)
  + COALESCE((SELECT SUM(l.credit - l.debit) FROM acc_voucher_lines l JOIN acc_vouchers v ON v.id=l.voucher_id WHERE v.is_deleted=0 AND l.account=CONCAT('supplier:', s.id)),0)`;
