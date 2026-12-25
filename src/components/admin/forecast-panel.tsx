"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  FORECAST_BACKUP_KEY,
  FORECAST_URL,
  capacityPercent,
  dayDrivers,
  forecastDateLong,
  forecastDayLabel,
  parseForecast,
  summarizeForecast,
  type Forecast,
  type ForecastDay,
} from "@/lib/forecast";

type ForecastState =
  | { status: "loading" }
  | { status: "ready"; forecast: Forecast; backup: boolean }
  | { status: "error"; message: string };

function readBackup(): Forecast | null {
  try {
    const stored = window.localStorage.getItem(FORECAST_BACKUP_KEY);
    if (!stored) return null;
    const parsed = parseForecast(JSON.parse(stored));
    return parsed.ok ? parsed.forecast : null;
  } catch {
    return null;
  }
}

function writeBackup(raw: unknown) {
  try {
    window.localStorage.setItem(FORECAST_BACKUP_KEY, JSON.stringify(raw));
  } catch {
    // Penyimpanan penuh atau diblokir: prakiraan cadangan saja yang hilang.
  }
}

async function loadForecast(): Promise<ForecastState> {
  let reason = "Berkas prakiraan tidak dapat dibaca.";
  try {
    const response = await fetch(FORECAST_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const raw: unknown = await response.json();
    const parsed = parseForecast(raw);
    if (parsed.ok) {
      writeBackup(raw);
      return { status: "ready", forecast: parsed.forecast, backup: false };
    }
    reason = parsed.error;
  } catch {
    // Jatuh ke prakiraan cadangan di bawah.
  }
  const backup = readBackup();
  if (backup) return { status: "ready", forecast: backup, backup: true };
  return { status: "error", message: reason };
}

/** Membaca keluaran model; bila pembaruan gagal, memakai pembaruan terakhir yang berhasil. */
export function useForecast(): ForecastState {
  const [state, setState] = useState<ForecastState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadForecast().then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

function alertText(forecast: Forecast): { over: boolean; text: string } {
  const { overDays, peak, peakDrivers } = summarizeForecast(forecast);
  if (overDays.length === 0 || !peak) {
    return {
      over: false,
      text: `Tidak ada hari yang diperkirakan melewati kapasitas ${forecast.dailyCapacity} penjemputan.`,
    };
  }
  return {
    over: true,
    text: `${overDays.length} dari ${forecast.days.length} hari diperkirakan melewati kapasitas ${forecast.dailyCapacity} penjemputan. Puncaknya ${forecastDayLabel(peak.date)} dengan sekitar ${Math.round(peak.total)} penjemputan, sehingga disarankan menyiapkan sampai ${peakDrivers} Driver.`,
  };
}

function ForecastNotice({ forecast, backup }: { forecast: Forecast; backup: boolean }) {
  const { over, text } = alertText(forecast);
  const Icon = over ? AlertTriangle : CheckCircle2;
  return (
    <div className="space-y-3">
      <div
        role={over ? "alert" : "status"}
        className={cn(
          "flex items-start gap-3 border-2 px-4 py-3",
          over ? "border-danger-fg bg-danger-bg" : "border-ink bg-paper-2",
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn("mt-0.5 h-5 w-5 shrink-0", over ? "text-danger-fg" : "text-accent")}
        />
        <p className={cn("text-sm leading-relaxed", over ? "text-danger-strong" : "text-ink")}>
          {text}
        </p>
      </div>
      {backup ? (
        <p className="border border-rule bg-waiting-bg px-4 py-3 text-13 text-waiting-fg">
          Pembaruan prakiraan gagal dibaca. Ditampilkan prakiraan cadangan dari pembaruan terakhir
          yang berhasil, dengan data hingga {forecastDateLong(forecast.dataUntil)}.
        </p>
      ) : null}
    </div>
  );
}

function CapacityBar({
  day,
  capacity,
  scale,
}: {
  day: ForecastDay;
  capacity: number;
  scale: number;
}) {
  const percent = capacityPercent(day, capacity);
  return (
    <div className="flex items-center gap-3">
      <div
        role="img"
        aria-label={`${Math.round(day.total)} dari kapasitas ${capacity} penjemputan, ${percent} persen`}
        className="relative h-2.5 min-w-0 flex-1 bg-paper-2"
      >
        <div
          className={cn("h-full", day.overCapacity ? "bg-danger-fg" : "bg-accent")}
          style={{ width: `${(percent / scale) * 100}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute -top-1 -bottom-1 w-0.5 bg-ink"
          style={{ left: `${(100 / scale) * 100}%` }}
        />
      </div>
      <span
        className={cn(
          "w-12 shrink-0 text-right text-13 font-medium",
          day.overCapacity ? "text-danger-fg" : "text-ink",
        )}
      >
        {percent}%
      </span>
    </div>
  );
}

export function ForecastPanel() {
  const state = useForecast();

  if (state.status === "loading") {
    return (
      <p className="border border-rule bg-paper-2 px-5 py-8 text-sm text-muted" role="status">
        Memuat prakiraan.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <div className="border-2 border-danger-fg bg-danger-bg px-5 py-4" role="alert">
        <p className="text-sm font-semibold text-danger-strong">Prakiraan belum dapat ditampilkan</p>
        <p className="mt-1 text-13 text-danger-strong">
          {state.message} Belum ada prakiraan cadangan yang tersimpan di peramban ini.
        </p>
      </div>
    );
  }

  const { forecast, backup } = state;
  const barScale =
    Math.max(100, ...forecast.days.map((day) => capacityPercent(day, forecast.dailyCapacity))) * 1.05;

  return (
    <div className="space-y-6">
      <ForecastNotice forecast={forecast} backup={backup} />

      <section className="border border-rule bg-paper">
        <div className="border-b border-rule px-5 py-4">
          <h2>Prakiraan penjemputan 7 hari</h2>
          <p className="mt-0.5 text-13 text-muted">
            Jumlah penjemputan per zona dengan rentang interval 80%, dibandingkan dengan kapasitas{" "}
            {forecast.dailyCapacity} penjemputan per hari.
          </p>
        </div>

        <div className="hidden grid-cols-[7rem_minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_5rem] gap-x-4 border-b border-ink px-5 py-2 text-13 font-medium text-muted md:grid">
          <span>Tanggal</span>
          <span>Total (garis = kapasitas)</span>
          {forecast.days[0]?.zones.map((zone) => (
            <span key={zone.zoneId}>{zone.zoneId}</span>
          ))}
          <span className="text-right">Driver</span>
        </div>

        <ul>
          {forecast.days.map((day) => (
            <li
              key={day.date}
              className="grid gap-x-4 gap-y-2 border-b border-rule px-5 py-3 last:border-b-0 md:grid-cols-[7rem_minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_5rem] md:items-center"
            >
              <div>
                <p className="text-sm font-medium text-ink">{forecastDayLabel(day.date)}</p>
                <p className="text-13 text-muted">{Math.round(day.total)} pesanan</p>
              </div>
              <CapacityBar day={day} capacity={forecast.dailyCapacity} scale={barScale} />
              {day.zones.map((zone) => (
                <div key={zone.zoneId} className="flex items-baseline justify-between gap-2 md:block">
                  <span className="text-13 text-muted md:hidden">{zone.zoneId}</span>
                  <p className="text-sm text-ink">
                    <span className="font-medium">{zone.predicted.toFixed(1)}</span>{" "}
                    <span className="text-13 text-muted">
                      ({zone.lower} sampai {zone.upper})
                    </span>
                  </p>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-2 md:block md:text-right">
                <span className="text-13 text-muted md:hidden">Driver disarankan</span>
                <p className="font-display text-2xl leading-none text-ink">{dayDrivers(day)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="border border-rule bg-paper p-5">
        <h2>Cara membaca</h2>
        <ul className="mt-3 space-y-2 border-t border-ink pt-3 text-sm leading-relaxed text-ink-2">
          <li>
            Angka per zona adalah prakiraan jumlah penjemputan, dan dalam kurung adalah batas bawah
            dan atas interval 80%.
          </li>
          <li>
            Jumlah Driver disarankan dihitung dari asumsi satu Driver melayani 10 penjemputan.
            Kapasitas {forecast.dailyCapacity} penjemputan per hari juga asumsi kelompok yang belum
            dikonfirmasi Owner.
          </li>
          <li>
            Model {forecast.modelVersion} dilatih dengan data sintetis hingga{" "}
            {forecastDateLong(forecast.dataUntil)}. Hasilnya menunjukkan cara kerja metode, bukan
            kondisi nyata Mamih Laundry.
          </li>
          <li>Prakiraan menjadi bahan pertimbangan Owner dan Admin, bukan perintah.</li>
        </ul>
      </section>
    </div>
  );
}

/** Ringkasan di dashboard: peringatan kapasitas dan deret mini 7 hari. */
export function ForecastSummaryCard() {
  const state = useForecast();

  return (
    <section className="mt-6 border border-rule bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2>Prakiraan kapasitas 7 hari</h2>
          <p className="mt-0.5 text-13 text-muted">
            Keluaran lapisan EDM untuk menyiapkan Driver sebelum pesanan menumpuk.
          </p>
        </div>
        <Link
          href="/admin/laporan"
          className="text-13 font-medium text-accent underline decoration-gold underline-offset-4 hover:text-accent-hover"
        >
          Lihat prakiraan lengkap
        </Link>
      </div>

      {state.status === "loading" ? (
        <p className="mt-4 text-sm text-muted" role="status">
          Memuat prakiraan.
        </p>
      ) : null}

      {state.status === "error" ? (
        <p className="mt-4 text-sm text-danger-fg" role="alert">
          Prakiraan belum dapat ditampilkan. {state.message}
        </p>
      ) : null}

      {state.status === "ready" ? <SummaryBody forecast={state.forecast} backup={state.backup} /> : null}
    </section>
  );
}

function SummaryBody({ forecast, backup }: { forecast: Forecast; backup: boolean }) {
  const { over, text } = alertText(forecast);
  const scale = Math.max(forecast.dailyCapacity, ...forecast.days.map((day) => day.total)) * 1.1;
  const capacityLine = (forecast.dailyCapacity / scale) * 100;

  return (
    <div className="mt-4 grid gap-5 md:grid-cols-[1fr_1.2fr] md:items-end">
      <div>
        <p className={cn("text-sm leading-relaxed", over ? "text-danger-fg" : "text-ink")}>{text}</p>
        {backup ? (
          <p className="mt-2 text-13 text-muted">
            Prakiraan cadangan, data hingga {forecastDateLong(forecast.dataUntil)}.
          </p>
        ) : null}
      </div>

      <div className="relative mb-6 h-28 border-b border-ink" role="img" aria-label="Total prakiraan penjemputan 7 hari terhadap kapasitas">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-dashed border-ink"
          style={{ bottom: `${capacityLine}%` }}
        />
        <div className="absolute inset-0 flex items-end gap-2">
          {forecast.days.map((day) => (
            <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <div
                className={cn("w-full", day.overCapacity ? "bg-danger-fg" : "bg-accent")}
                style={{ height: `${(day.total / scale) * 100}%` }}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 -bottom-5 flex gap-2">
          {forecast.days.map((day) => (
            <span key={day.date} className="min-w-0 flex-1 text-center text-xs text-muted">
              {forecastDayLabel(day.date).split(",")[0]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
