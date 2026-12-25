import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  capacityPercent,
  dayDrivers,
  forecastDateLong,
  forecastDayLabel,
  parseForecast,
  summarizeForecast,
} from "@/lib/forecast";

const raw = JSON.parse(readFileSync("public/prakiraan.json", "utf8")) as Record<string, unknown>;

interface RawZone {
  id_zona: string;
  prediksi: number;
  bawah: number;
  atas: number;
  saran_driver: number;
}

interface RawDay {
  tanggal: string;
  total: number;
  melebihi_kapasitas: boolean;
  zona: RawZone[];
}

interface RawForecast {
  versi_model?: string;
  kapasitas_jemput_harian: number;
  prakiraan: RawDay[];
}

function clone(): RawForecast {
  return JSON.parse(JSON.stringify(raw)) as RawForecast;
}

function parsed() {
  const result = parseForecast(raw);
  if (!result.ok) throw new Error(result.error);
  return result.forecast;
}

test("berkas public/prakiraan.json memenuhi kontrak poisson-v1.0", () => {
  const forecast = parsed();
  assert.equal(forecast.modelVersion, "poisson-v1.0");
  assert.equal(forecast.dailyCapacity, 20);
  assert.equal(forecast.days.length, 7);
  assert.ok(forecast.days.every((day) => day.zones.length === 3));
});

test("menolak berkas yang bukan objek atau tidak lengkap", () => {
  assert.equal(parseForecast(null).ok, false);
  assert.equal(parseForecast([]).ok, false);
  const missing = clone();
  delete missing.versi_model;
  assert.equal(parseForecast(missing).ok, false);
});

test("menolak prakiraan yang tidak tepat 7 hari", () => {
  const short = clone();
  short.prakiraan = short.prakiraan.slice(0, 6);
  const result = parseForecast(short);
  assert.equal(result.ok, false);
});

test("menolak total yang tidak sama dengan jumlah zona", () => {
  const broken = clone();
  broken.prakiraan[0].total = 99;
  broken.prakiraan[0].melebihi_kapasitas = true;
  assert.equal(parseForecast(broken).ok, false);
});

test("menolak penanda kapasitas yang tidak sesuai total", () => {
  const broken = clone();
  broken.prakiraan[0].melebihi_kapasitas = false;
  assert.equal(parseForecast(broken).ok, false);
});

test("menolak interval yang tidak mengapit prediksi", () => {
  const broken = clone();
  broken.prakiraan[2].zona[1].bawah = 50;
  assert.equal(parseForecast(broken).ok, false);
});

test("ringkasan: hari melebihi kapasitas, puncak, dan Driver puncak", () => {
  const forecast = parsed();
  const summary = summarizeForecast(forecast);
  assert.equal(summary.overDays.length, 7);
  assert.equal(summary.peak?.date, "2026-11-07");
  assert.equal(summary.peak?.total, 29.2);
  assert.equal(summary.peakDrivers, 4);
});

test("ringkasan: tanpa hari melebihi kapasitas", () => {
  const calm = clone();
  calm.kapasitas_jemput_harian = 40;
  for (const day of calm.prakiraan) day.melebihi_kapasitas = false;
  const result = parseForecast(calm);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(summarizeForecast(result.forecast).overDays.length, 0);
});

test("saran Driver per hari menjumlah saran per zona", () => {
  const forecast = parsed();
  assert.equal(dayDrivers(forecast.days[0]), 4);
  assert.equal(dayDrivers(forecast.days[1]), 3);
});

test("persen kapasitas dibulatkan dan boleh lebih dari 100", () => {
  const forecast = parsed();
  assert.equal(capacityPercent(forecast.days[6], forecast.dailyCapacity), 146);
  assert.equal(capacityPercent(forecast.days[2], forecast.dailyCapacity), 104);
});

test("label tanggal tidak bergantung zona waktu", () => {
  assert.equal(forecastDayLabel("2026-11-01"), "Min, 1 Nov");
  assert.equal(forecastDayLabel("2026-11-07"), "Sab, 7 Nov");
  assert.equal(forecastDateLong("2026-10-31"), "31 Okt 2026");
  assert.equal(forecastDayLabel("bukan-tanggal"), "bukan-tanggal");
});
