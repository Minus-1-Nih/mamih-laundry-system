import { test } from "node:test";
import assert from "node:assert/strict";

import { DEMO_NOW } from "@/lib/demo-date";
import {
  parseOrderMessage,
  validateParsedOrder,
  type ParsedOrder,
} from "@/lib/parse-order";

const TODAY = DEMO_NOW;

function message(overrides: Record<string, string> = {}): string {
  const fields: Record<string, string> = {
    Nama: "Uji Parser",
    "No HP": "0812-9999-0001",
    Layanan: "Cuci Kering Setrika",
    Paket: "Reguler",
    Zona: "Sukabirus",
    Patokan: "Kos Melati No. 21",
    Jadwal: "4 Nov, 14:30",
    ...overrides,
  };
  return Object.entries(fields)
    .map(([label, value]) => `${label}: ${value}`)
    .join("\n");
}

test("an unknown zone echoes the rejected text and lists the valid options", () => {
  const result = parseOrderMessage(message({ Zona: "Bandung" }), {
    today: TODAY,
  });

  assert.equal(result.data.zoneId, "");
  assert.match(
    result.errors.zoneId ?? "",
    /Zona "Bandung" tidak dikenali/,
  );
  assert.match(result.errors.zoneId ?? "", /Z2 Sukapura/);
  assert.match(result.errors.zoneId ?? "", /Z3 Ciganitri/);
});

test("a zone name with extra words still resolves to its code", () => {
  const result = parseOrderMessage(message({ Zona: "Sukabirus Kota" }), {
    today: TODAY,
  });

  assert.equal(result.data.zoneId, "Z1");
  assert.equal(result.errors.zoneId, undefined);
});

test("an alias-resolved service raises a visible warning", () => {
  const result = parseOrderMessage(message({ Layanan: "Cuci Helm" }), {
    today: TODAY,
  });

  assert.equal(result.data.service, "Helm");
  assert.equal(result.errors.service, undefined);
  assert.match(
    result.warnings.service ?? "",
    /Layanan "Cuci Helm" dibaca sebagai Helm/,
  );
});

test("an exact service label stays silent", () => {
  const result = parseOrderMessage(message(), { today: TODAY });

  assert.equal(result.data.service, "Cuci Setrika");
  assert.equal(result.warnings.service, undefined);
});

test("a blank manual form names the zone and its options", () => {
  const blank: ParsedOrder = {
    customerName: "",
    phone: "",
    service: "",
    tier: "",
    zoneId: "",
    landmark: "",
    schedule: "",
    scheduleDate: "2026-11-04",
    note: "",
  };

  const { errors } = validateParsedOrder(blank, { today: TODAY });

  assert.match(errors.zoneId ?? "", /Pilih zona: Z1 Sukabirus/);
  assert.match(errors.customerName ?? "", /Nama pelanggan wajib diisi/);
  assert.match(errors.schedule ?? "", /Jadwal penjemputan wajib diisi/);
});

test("a complete message parses without errors or warnings", () => {
  const result = parseOrderMessage(message(), { today: TODAY });

  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.requiredFound, 6);
});
