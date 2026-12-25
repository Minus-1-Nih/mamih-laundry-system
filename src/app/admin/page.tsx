"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ForecastSummaryCard } from "@/components/admin/forecast-panel";
import {
  StatusBreakdownPanel,
  ZoneBreakdownPanel,
} from "@/components/admin/dashboard-breakdown";
import { OrderDocketList } from "@/components/admin/order-docket-list";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { cn } from "@/lib/cn";
import { DEMO_DATE_LONG } from "@/lib/demo-date";
import {
  isOverdue,
  isSessionActive,
  orderSequence,
  sessionLabel,
  todayKey,
} from "@/lib/format";
import {
  activeOrders,
  backlogOrders,
  overdueOrders,
  readyWithoutDriver,
  statusBreakdown,
  todayOrders,
  zoneBreakdown,
} from "@/lib/selectors";
import {
  legFor,
  operatingHours,
  serviceHours,
  sessionUsed,
} from "@/lib/sessions";
import { useAppStore } from "@/lib/store";
import type { OperationalSession } from "@/lib/types";

function Metric({
  label,
  value,
  caption,
  alert = false,
}: {
  label: string;
  value: number;
  caption: string;
  alert?: boolean;
}) {
  return (
    <div className="px-4 py-4 first:pl-0 last:pr-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="small-print text-muted">{label}</p>
        <p className="font-display text-4xl leading-none">{value}</p>
      </div>
      <p className={cn("mt-3 text-13", alert ? "text-danger-fg" : "text-muted")}>
        {caption}
      </p>
    </div>
  );
}

function SessionBlock({
  session,
  used,
  drivers,
}: {
  session: OperationalSession;
  used: number;
  drivers: number;
}) {
  const active = isSessionActive(session.start, session.end) && session.open;
  const fill = Math.min(100, Math.round((used / session.capacity) * 100));

  return (
    <div
      className={cn(
        "border-t-2 border-ink px-4 py-4",
        active &&
          "border-accent bg-accent-soft shadow-[inset_0_2px_0_var(--color-accent)]",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink">{sessionLabel(session.type)}</p>
        <span
          className={cn(
            "small-print flex shrink-0 items-center gap-1.5",
            active ? "text-ink" : "text-muted",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              active ? "bg-ready-bg" : "bg-muted/60",
            )}
          />
          {active ? "Berlangsung" : "Terjadwal"}
        </span>
      </div>
      <p className="mt-4 font-display text-3xl leading-none">
        {used}{" "}
        <span className="text-base text-muted">/ {session.capacity} pesanan</span>
      </p>
      <div
        aria-hidden="true"
        className="mt-3 h-1.5 w-full bg-paper-2"
      >
        <div
          className={cn("h-full", used >= session.capacity ? "bg-danger-fg" : "bg-accent")}
          style={{ width: `${fill}%` }}
        />
      </div>
      <p className="small-print mt-3 border-t border-rule pt-2 text-muted">
        {session.start}-{session.end} WIB, konfirmasi sampai {session.cutoff},{" "}
        {drivers} driver
      </p>
    </div>
  );
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const orders = useAppStore((state) => state.orders);
  const zones = useAppStore((state) => state.zones);
  const users = useAppStore((state) => state.users);
  const sessions = useAppStore((state) => state.sessions);

  const today = todayOrders(orders);
  const running = activeOrders(orders);
  const backlog = backlogOrders(orders);
  const statusRows = statusBreakdown(today);
  const zoneRows = zoneBreakdown(
    today,
    zones.map((zone) => zone.id),
  );
  const done = statusRows.find((row) => row.status === "selesai")?.count ?? 0;
  const todayRunning = today.length - done;
  const late = overdueOrders(today);
  const withoutDriver = readyWithoutDriver(today);
  const hours = operatingHours();
  const courierHours = serviceHours(sessions);
  const day = todayKey();
  const driverCount = users.filter((user) => user.role === "driver").length;
  const unallocated = orders.filter(
    (order) => !order.deletedAt && (!order.scheduleDate || !order.deliveryDate),
  ).length;
  const recent = [...today]
    .sort((a, b) => orderSequence(a.code) - orderSequence(b.code))
    .slice(0, 5);
  const pages = Math.max(1, Math.ceil(today.length / 5));

  return (
    <>
      <AdminPageHeader
        title="Dashboard operasional"
        subtitle={`${DEMO_DATE_LONG} · gerai ${hours} · antar jemput ${courierHours}`}
        action={
          <Link
            href="/admin/pesanan/baru"
            className="inline-flex h-11 items-center gap-2 rounded-control border border-accent bg-accent px-4 text-sm font-medium text-accent-ink transition-[background-color,border-color] duration-[var(--dur-micro)] hover:border-accent-hover hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Input pesanan
          </Link>
        }
      />

      <div className="grid border-y-2 border-ink sm:grid-cols-2 sm:divide-x sm:divide-rule xl:grid-cols-4 xl:divide-y-0">
        <Metric
          label="Total pesanan hari ini"
          value={today.length}
          caption={`${done} selesai, ${todayRunning} berjalan`}
        />
        <Metric
          label="Pesanan berjalan"
          value={running.length}
          caption={
            backlog.length
              ? `${todayRunning} hari ini, ${backlog.length} backlog`
              : `${todayRunning} pesanan hari ini`
          }
        />
        <Metric
          label="Selesai hari ini"
          value={done}
          caption={`${done} dari ${today.length} pesanan hari ini`}
        />
        <Metric
          label="Perlu tindak lanjut"
          value={late.length + withoutDriver.length}
          caption={`${late.length} terlambat, ${withoutDriver.length} belum diambil`}
          alert={late.length + withoutDriver.length > 0}
        />
      </div>

      <ForecastSummaryCard />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <StatusBreakdownPanel rows={statusRows} total={today.length} />
        <ZoneBreakdownPanel
          zones={zones}
          rows={zoneRows}
          backlogCount={backlog.length}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="border border-rule bg-paper">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-5 py-4">
            <div>
              <h2>
                Sesi operasional hari ini
              </h2>
              <p className="mt-0.5 text-13 text-muted">
                Gerai buka {hours}.{" "}
                {sessions
                  .map(
                    (session) =>
                      `${sessionLabel(session.type)} ${session.start}-${session.end}`,
                  )
                  .join(", ")}
                .{" "}
                {unallocated > 0
                  ? `${unallocated} pesanan belum dialokasikan.`
                  : "Semua pesanan sudah dialokasikan."}
              </p>
            </div>
            <Link
              href="/admin/pengaturan"
              className="text-13 font-medium text-accent underline decoration-gold underline-offset-4 hover:text-accent-hover"
            >
              Kelola sesi
            </Link>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {sessions.map((session) => (
              <SessionBlock
                key={session.type}
                session={session}
                used={sessionUsed(orders, session.type, day)}
                drivers={driverCount}
              />
            ))}
          </div>
        </section>

        <section className="border border-rule bg-paper p-5">
          <h2>Perlu perhatian</h2>
          <p className="mt-0.5 text-13 text-muted">
            Pantauan operasional hari ini dan backlog yang masih berjalan.
          </p>
          <dl className="mt-3 border-t border-ink">
            {[
              {
                label: "Terlambat dijemput",
                value: late.length,
                hint: "Melewati jam jemput hari ini.",
              },
              {
                label: "Siap belum diambil",
                value: withoutDriver.length,
                hint: "Belum ada kurir yang memegang tugas.",
              },
              {
                label: "Backlog hari sebelumnya",
                value: backlog.length,
                hint: "Masih berjalan dari hari lain.",
              },
              {
                label: "Belum dialokasikan",
                value: unallocated,
                hint: "Tanggal jemput atau antar belum lengkap.",
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3 border-b border-rule py-3 last:border-b-0"
              >
                <dt>
                  <p className="text-sm font-medium text-ink">{row.label}</p>
                  <p className="mt-0.5 text-13 text-muted">{row.hint}</p>
                </dt>
                <dd className="shrink-0 font-display text-2xl leading-none text-ink">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <Link
            href="/admin/pesanan"
            className="mt-4 inline-flex text-13 font-medium text-accent underline decoration-gold underline-offset-4 hover:text-accent-hover"
          >
            Buka kelola pesanan
          </Link>
        </section>
      </div>

      <section className="mt-6 border border-rule bg-paper">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule px-5 py-4">
          <div>
            <h2>Pesanan terbaru</h2>
            <p className="mt-0.5 text-13 text-muted">
              {recent.length} dari {today.length} pesanan hari ini, diperbarui 2
              menit lalu
            </p>
          </div>
          <Link
            href="/admin/pesanan"
            className="text-13 font-medium text-accent underline decoration-gold underline-offset-4 hover:text-accent-hover"
          >
            Lihat semua pesanan
          </Link>
        </div>

        {recent.length ? (
          <>
            <div className="hidden md:block">
              <Table>
              <THead>
                <TR>
                  <TH>Kode</TH>
                  <TH>Pelanggan</TH>
                  <TH className="hidden sm:table-cell">Zona</TH>
                  <TH className="hidden md:table-cell">Sesi</TH>
                  <TH>Status</TH>
                  <TH className="hidden sm:table-cell">Jadwal</TH>
                </TR>
              </THead>
              <TBody>
                {recent.map((order) => (
                  <TR key={order.code}>
                    <TD>
                      <Link
                        href={`/admin/pesanan?detail=${encodeURIComponent(order.code)}`}
                        className="font-outlier text-13 font-semibold whitespace-nowrap text-ink hover:text-accent"
                      >
                        {order.code}
                      </Link>
                    </TD>
                    <TD>
                      <Link
                        href={`/admin/pesanan?detail=${encodeURIComponent(order.code)}`}
                        className="text-sm font-medium text-ink hover:text-accent"
                      >
                        {order.customerName}
                      </Link>
                    </TD>
                    <TD className="hidden text-sm sm:table-cell">
                      {order.zoneId},{" "}
                      {zones.find((zone) => zone.id === order.zoneId)?.name}
                    </TD>
                    <TD className="hidden text-sm text-muted md:table-cell">
                      {sessionLabel(legFor(order))}
                    </TD>
                    <TD>
                      <StatusBadge
                        status={order.status}
                        overdue={isOverdue(order)}
                      />
                    </TD>
                    <TD className="hidden whitespace-nowrap text-sm sm:table-cell">
                      {order.schedule}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            </div>

            <OrderDocketList
              orders={recent}
              zones={zones}
              users={users}
              onOpen={(code) =>
                router.push(`/admin/pesanan?detail=${encodeURIComponent(code)}`)
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule px-5 py-3 text-13 text-muted">
              <span>
                Menampilkan {recent.length} dari {today.length} pesanan hari ini
              </span>
              <span>Halaman 1 dari {pages}</span>
            </div>
          </>
        ) : (
          <div className="p-5">
            <EmptyState
              title="Belum ada pesanan hari ini"
              description="Pesanan yang masuk lewat input WhatsApp akan tampil di sini."
            />
          </div>
        )}
      </section>
    </>
  );
}
