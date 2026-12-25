import { statusLabels } from "@/components/ui/status-badge";
import { cn } from "@/lib/cn";
import type { StatusBreakdownRow, ZoneBreakdownRow } from "@/lib/selectors";
import { ORDER_STATUSES } from "@/lib/status-flow";
import type { OrderStatus, Zone } from "@/lib/types";

const STATUS_FILL: Record<OrderStatus, string> = {
  menunggu: "bg-gold",
  dicuci: "bg-accent/50",
  siap: "bg-accent",
  selesai: "bg-muted/60",
};

function percent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

function barLabel(rows: StatusBreakdownRow[]): string {
  const parts = rows
    .filter((row) => row.count > 0)
    .map((row) => `${row.count} ${statusLabels[row.status].toLowerCase()}`);
  return parts.length > 0 ? parts.join(", ") : "Belum ada pesanan";
}

export function BreakdownBar({
  rows,
  total,
  className,
}: {
  rows: StatusBreakdownRow[];
  total: number;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={barLabel(rows)}
      className={cn("flex w-full overflow-hidden bg-paper-2", className)}
    >
      {total > 0
        ? rows.map((row) =>
            row.count > 0 ? (
              <span
                key={row.status}
                className={STATUS_FILL[row.status]}
                style={{ width: `${(row.count / total) * 100}%` }}
              />
            ) : null,
          )
        : null}
    </div>
  );
}

export function StatusBreakdownPanel({
  rows,
  total,
}: {
  rows: StatusBreakdownRow[];
  total: number;
}) {
  return (
    <section className="border border-rule bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2>Status pesanan hari ini</h2>
          <p className="mt-0.5 text-13 text-muted">
            Komposisi {total} pesanan yang masuk hari ini.
          </p>
        </div>
        <span className="small-print text-muted">Total {total}</span>
      </div>

      {total > 0 ? (
        <>
          <BreakdownBar rows={rows} total={total} className="mt-4 h-2.5" />
          <dl className="mt-4 border-t border-ink">
            {rows.map((row) => (
              <div
                key={row.status}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-rule py-2.5 last:border-b-0"
              >
                <dt className="flex min-w-0 items-center gap-2 text-13 text-ink">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      STATUS_FILL[row.status],
                    )}
                  />
                  <span className="truncate">{statusLabels[row.status]}</span>
                </dt>
                <dd className="text-right text-13">
                  <span className="font-semibold text-ink">{row.count}</span>
                  <span className="ml-2 text-muted">
                    {percent(row.count, total)}%
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-4 border-t border-rule pt-3 text-sm text-muted">
          Belum ada pesanan yang masuk hari ini.
        </p>
      )}
    </section>
  );
}

export function ZoneBreakdownPanel({
  zones,
  rows,
  backlogCount,
}: {
  zones: Zone[];
  rows: ZoneBreakdownRow[];
  backlogCount: number;
}) {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const max = Math.max(1, ...rows.map((row) => row.total));

  return (
    <section className="border border-rule bg-paper p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2>Sebaran zona hari ini</h2>
          <p className="mt-0.5 text-13 text-muted">
            {total} pesanan tersebar di {rows.length} zona layanan.
          </p>
        </div>
      </div>

      <dl className="mt-3 border-t border-ink">
        {rows.map((row) => {
          const zone = zones.find((item) => item.id === row.zoneId);
          const statusRows: StatusBreakdownRow[] = ORDER_STATUSES.map(
            (status) => ({
              status,
              count: row.byStatus[status],
            }),
          );

          return (
            <div
              key={row.zoneId}
              className="border-b border-rule py-3 last:border-b-0"
            >
              <div className="flex items-baseline justify-between gap-3">
                <dt className="flex min-w-0 items-baseline gap-2 text-sm text-ink">
                  <span className="small-print text-muted">{row.zoneId}</span>
                  <span className="truncate">{zone?.name ?? "Zona"}</span>
                </dt>
                <dd className="shrink-0 text-sm font-medium text-ink">
                  {row.total}{" "}
                  <span className="font-normal text-muted">pesanan</span>
                </dd>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 bg-paper-2">
                  <div
                    className="h-full bg-accent"
                    style={{ width: `${(row.total / max) * 100}%` }}
                  />
                </div>
                <span className="w-9 shrink-0 text-right text-xs text-muted">
                  {percent(row.total, total)}%
                </span>
              </div>
              <BreakdownBar
                rows={statusRows}
                total={row.total}
                className="mt-1.5 h-1"
              />
            </div>
          );
        })}
      </dl>

      <p className="small-print mt-4 border-t border-rule pt-3 text-muted">
        {backlogCount > 0
          ? `${backlogCount} pesanan dari hari sebelumnya masih berjalan.`
          : "Tidak ada backlog dari hari sebelumnya."}
      </p>
    </section>
  );
}
