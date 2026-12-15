import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-02: Operational Dashboard
 * Test Case ID: TC.ADM.002
 * Skenario: Positive & Negative
 * Deskripsi: Dashboard admin menampilkan metrik harian, kartu sesi aktif,
 *            sebaran zona Z1-Z3, dan tabel pesanan terbaru; akses tanpa sesi ditolak.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("TC.ADM.002 - Dashboard operasional admin", () => {
  test("Positive: metrik harian, sesi, sebaran zona, dan pesanan terbaru tampil", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // --- Step 1: Ringkasan metrik harian ---
    for (const label of [
      "Total pesanan hari ini",
      "Pesanan berjalan",
      "Selesai hari ini",
      "Perlu tindak lanjut",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    // Caption metrik pertama membuktikan angkanya benar-benar dihitung.
    await expect(page.getByText(/\d+ selesai, \d+ berjalan/)).toBeVisible();

    // --- Step 2: Komposisi status pesanan hari ini ---
    const statusPanel = page
      .locator("section")
      .filter({ hasText: "Status pesanan hari ini" });

    for (const label of [
      "Menunggu Penjemputan",
      "Sedang Dicuci",
      "Siap Diantar",
      "Selesai",
    ]) {
      await expect(statusPanel.getByText(label, { exact: true })).toBeVisible();
    }

    // --- Step 3: Sebaran zona layanan Z1-Z3 ---
    const zonePanel = page
      .locator("section")
      .filter({ hasText: "Sebaran zona hari ini" });

    for (const [id, name] of [
      ["Z1", "Sukabirus"],
      ["Z2", "Sukapura"],
      ["Z3", "Ciganitri"],
    ]) {
      await expect(zonePanel.getByText(id, { exact: true })).toBeVisible();
      await expect(zonePanel.getByText(name, { exact: true })).toBeVisible();
    }

    // --- Step 4: Kartu sesi operasional (jam diambil dari seed, bukan hardcode) ---
    // Demo clock 4 Nov 2026 14.00 WIB: sesi penjemputan berlangsung,
    // sesi pengantaran masih terjadwal.
    const sessionPanel = page
      .locator("section")
      .filter({ hasText: "Sesi operasional hari ini" });

    await expect(
      sessionPanel.getByText("Penjemputan", { exact: true }),
    ).toBeVisible();
    await expect(
      sessionPanel.getByText("Pengantaran", { exact: true }),
    ).toBeVisible();
    await expect(sessionPanel.getByText(/12\.00-21\.00 WIB/)).toBeVisible();
    await expect(sessionPanel.getByText(/18\.00-22\.00 WIB/)).toBeVisible();
    await expect(
      sessionPanel.getByText("Berlangsung", { exact: true }),
    ).toBeVisible();
    await expect(
      sessionPanel.getByText("Terjadwal", { exact: true }),
    ).toBeVisible();

    // --- Step 5: Tabel pesanan terbaru berisi kode berformat Z1-YYMMDD-NNN ---
    await expect(
      page.getByRole("heading", { name: "Pesanan terbaru" }),
    ).toBeVisible();
    await expect(
      page.getByText(/Menampilkan \d+ dari \d+ pesanan hari ini/),
    ).toBeVisible();
    await expect(
      page
        .getByText(/^Z[123]-\d{6}-\d{3}$/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });

  test("Negative: /admin tanpa sesi diarahkan ke halaman masuk admin", async ({
    page,
  }) => {
    // --- Step 1: Buka dashboard tanpa login (context baru, localStorage kosong) ---
    await page.goto("/admin");

    // --- Step 2: RoleGuard mengalihkan ke /masuk/admin, bukan merender data ---
    await expect(page).toHaveURL(/\/masuk\/admin/);
    await expect(
      page.getByRole("heading", { name: "Masuk sebagai Admin." }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Dashboard operasional" }),
    ).toHaveCount(0);
  });
});
