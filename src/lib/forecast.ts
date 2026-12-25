// Lapisan EDM -> situs. Membaca berkas keluaran model (kontrak data poisson-v1.0)
// yang dibuat forecast_export.py pada fase Deployment CRISP-DM.
// Berkas ditempatkan di public/prakiraan.json dan dibaca halaman Laporan.

export interface ForecastZone {
  zoneId: string;
  predicted: number;
  lower: number;
  upper: number;
  suggestedDrivers: number;
}

export interface ForecastDay {
  date: string;
  total: number;
  overCapacity: boolean;
  zones: ForecastZone[];
}

export interface Forecast {
  modelVersion: string;
  createdAt: string;
  dataUntil: string;
  dailyCapacity: number;
  days: ForecastDay[];
}

export type ForecastResult =
  | { ok: true; forecast: Forecast }
  | { ok: false; error: string };

export interface ForecastSummary {
  overDays: ForecastDay[];
  peak: ForecastDay | null;
  peakDrivers: number;
}

export const FORECAST_URL = "/prakiraan.json";
export const FORECAST_BACKUP_KEY = "laundria-forecast-last-good";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function fail(error: string): ForecastResult {
  return { ok: false, error };
}

/** Pemeriksaan skema kontrak data, sejajar dengan validasi_kontrak pada skrip Python. */
export function parseForecast(raw: unknown): ForecastResult {
  if (!isRecord(raw)) return fail("Berkas prakiraan bukan objek JSON.");
  const { versi_model, dibuat_pada, data_hingga, kapasitas_jemput_harian, prakiraan } = raw;
  if (
    typeof versi_model !== "string" ||
    typeof dibuat_pada !== "string" ||
    typeof data_hingga !== "string" ||
    !isNumber(kapasitas_jemput_harian) ||
    !Array.isArray(prakiraan)
  ) {
    return fail("Atribut tingkat atas kontrak data tidak lengkap.");
  }
  if (kapasitas_jemput_harian <= 0) return fail("Kapasitas harian harus positif.");
  if (prakiraan.length !== 7) return fail("Prakiraan harus memuat 7 hari.");

  const days: ForecastDay[] = [];
  for (const item of prakiraan) {
    if (!isRecord(item) || typeof item.tanggal !== "string" || !isNumber(item.total)) {
      return fail("Satu hari prakiraan tidak memenuhi kontrak data.");
    }
    if (typeof item.melebihi_kapasitas !== "boolean" || !Array.isArray(item.zona)) {
      return fail(`Hari ${item.tanggal} tidak memuat penanda kapasitas atau daftar zona.`);
    }
    if (item.zona.length !== 3) return fail(`Hari ${item.tanggal} harus memuat 3 zona.`);

    const zones: ForecastZone[] = [];
    for (const z of item.zona) {
      if (
        !isRecord(z) ||
        typeof z.id_zona !== "string" ||
        !isNumber(z.prediksi) ||
        !isNumber(z.bawah) ||
        !isNumber(z.atas) ||
        !isNumber(z.saran_driver)
      ) {
        return fail(`Zona pada ${item.tanggal} tidak memenuhi kontrak data.`);
      }
      if (z.bawah > z.prediksi || z.prediksi > z.atas + 1e-9) {
        return fail(`Interval ${z.id_zona} pada ${item.tanggal} tidak mengapit prediksi.`);
      }
      zones.push({
        zoneId: z.id_zona,
        predicted: z.prediksi,
        lower: z.bawah,
        upper: z.atas,
        suggestedDrivers: z.saran_driver,
      });
    }

    const sum = zones.reduce((acc, z) => acc + z.predicted, 0);
    if (Math.abs(sum - item.total) >= 0.5) {
      return fail(`Total ${item.tanggal} tidak sama dengan jumlah prediksi zona.`);
    }
    if (item.melebihi_kapasitas !== item.total > kapasitas_jemput_harian) {
      return fail(`Penanda kapasitas ${item.tanggal} tidak sesuai dengan totalnya.`);
    }
    days.push({
      date: item.tanggal,
      total: item.total,
      overCapacity: item.melebihi_kapasitas,
      zones,
    });
  }

  return {
    ok: true,
    forecast: {
      modelVersion: versi_model,
      createdAt: dibuat_pada,
      dataUntil: data_hingga,
      dailyCapacity: kapasitas_jemput_harian,
      days,
    },
  };
}

/** Jumlah Driver yang disarankan pada satu hari, dijumlah dari saran per zona. */
export function dayDrivers(day: ForecastDay): number {
  return day.zones.reduce((acc, z) => acc + z.suggestedDrivers, 0);
}

export function summarizeForecast(forecast: Forecast): ForecastSummary {
  const overDays = forecast.days.filter((day) => day.overCapacity);
  const peak = forecast.days.reduce<ForecastDay | null>(
    (best, day) => (best === null || day.total > best.total ? day : best),
    null,
  );
  const peakDrivers = forecast.days.reduce((max, day) => Math.max(max, dayDrivers(day)), 0);
  return { overDays, peak, peakDrivers };
}

/** Persen kapasitas yang terpakai pada satu hari (bisa lebih dari 100). */
export function capacityPercent(day: ForecastDay, capacity: number): number {
  return Math.round((day.total / capacity) * 100);
}

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** "2026-11-01" menjadi "Min, 1 Nov". Tidak bergantung pada zona waktu peramban. */
export function forecastDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[weekday]}, ${d} ${MONTHS[m - 1]}`;
}

/** "2026-10-31" menjadi "31 Okt 2026". */
export function forecastDateLong(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
