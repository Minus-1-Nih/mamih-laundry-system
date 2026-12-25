import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ForecastPanel } from "@/components/admin/forecast-panel";

export default function AdminReportsPage() {
  return (
    <>
      <AdminPageHeader
        title="Prakiraan kapasitas"
        subtitle="Prakiraan jumlah penjemputan per zona untuk 7 hari ke depan, hasil lapisan EDM"
      />
      <ForecastPanel />
    </>
  );
}
