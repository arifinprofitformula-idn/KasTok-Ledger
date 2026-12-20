import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { detectWorkbookType } from "../lib/order-parser.ts";
import { parseWorkbook } from "../lib/parser.ts";

function arrayBuffer(bytes) {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

test("parser maps TikTok Bayaran to canonical Withdrawal", () => {
  const workbook = XLSX.utils.book_new();
  const rows = [
    ["Jenis transaksi", "ID referensi", "Waktu permintaan", "Total", "Status", "Waktu keberhasilan", "Rekening bank"],
    ["Bayaran", "3877529002250045299", "2026/12/20", "-548166", "Ditransfer", "2026/12/20", "********7997"]
  ];
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "Riwayat penarikan");
  const bytes = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  const result = parseWorkbook(arrayBuffer(bytes), "income.xlsx", new Set());

  assert.equal(result.error, null);
  assert.equal(result.transactions.length, 1);
  assert.equal(result.transactions[0].type, "Withdrawal");
  assert.equal(result.transactions[0].amount, -548166);
  assert.equal(result.transactions[0].transaction_date, "2026-12-20");
});

test("CSV transaction history is detected and parsed", () => {
  const csv = [
    "Jenis transaksi,ID referensi,Waktu permintaan,Total,Status,Waktu keberhasilan,Rekening bank",
    "Bayaran,3877529002250045299,2026/12/20,-548166,Ditransfer,2026/12/20,********7997"
  ].join("\n");
  const bytes = new TextEncoder().encode(csv);
  const buffer = arrayBuffer(bytes);

  assert.equal(detectWorkbookType(buffer), "transactions");
  const result = parseWorkbook(buffer, "income.csv", new Set());
  assert.equal(result.error, null);
  assert.equal(result.transactions.length, 1);
  assert.equal(result.transactions[0].type, "Withdrawal");
});
