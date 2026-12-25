import { test, expect } from "@playwright/test";

/**
 * PBI-DRV-01: Empty State
 * Test Case ID: TC.DRV.008
 * Skenario: Negative
 * Deskripsi: Sistem menampilkan informasi keadaan kosong secara rapi saat daftar
 *            tugas tidak tersedia.
 * Prekondisi: Kurir aktif masuk ke halaman /driver, namun belum ada tugas yang
 *             dialokasikan pada zonanya — atau filter yang dipilih tidak memiliki tugas.
 */

test.describe("TC.DRV.008 - Penanganan tampilan apabila tidak ada tugas aktif (Empty State)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/masuk/driver");
    await page.fill("#identifier", "rizky");
    await page.fill("#password", "driver123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/driver/);
    await expect(page.getByRole("heading", { name: /Halo,/i })).toBeVisible({ timeout: 10000 });
  });

  test("Memilih filter kategori yang tidak memiliki tugas menampilkan pesan empty state yang rapi", async ({
    page,
  }) => {
    // Buka halaman /driver — pastikan tidak blank
    await expect(page.locator("body")).not.toBeEmpty();

    // Pada 14.00 sesi pengantaran belum dimulai, jadi filter Pengantaran kosong.
    const deliveryFilter = page.getByRole("button", { name: /^Pengantaran \(/ });
    await expect(deliveryFilter).toBeVisible({ timeout: 5000 });
    await deliveryFilter.click();

    // Verifikasi: pesan empty state spesifik kategori tampil
    await expect(
      page.getByText("Tidak ada tugas pengantaran di sesi ini"),
    ).toBeVisible();

    // Verifikasi: Tidak ada blank screen — heading driver masih tampil
    await expect(page.getByRole("heading", { name: /Halo,/i })).toBeVisible();

    // Verifikasi: konten driver masih merender (ada navigasi tab)
    await expect(page.getByRole("button", { name: /Daftar Tugas Aktif/i })).toBeVisible();
  });

  test("Filter kategori Penjemputan dengan nol tugas tidak menampilkan halaman kosong/rusak", async ({
    page,
  }) => {
    // Selesaikan semua kartu penjemputan yang ada agar filter Penjemputan = 0
    const pendingPickup = page
      .locator("article")
      .filter({ hasText: "Menunggu Penjemputan" });

    while ((await pendingPickup.count()) > 0) {
      const card = pendingPickup.first();

      // Klaim dulu, baru selesaikan (alur MNI-9)
      await card.getByRole("button", { name: "Ambil Tugas" }).click();
      await card.getByRole("button", { name: "Selesaikan Penjemputan" }).click();
      await page.getByRole("button", { name: "Ya, Selesaikan Penjemputan" }).click();
      // Tunggu modal tutup sebelum lanjut
      await expect(
        page.getByRole("dialog", { name: "Konfirmasi Penjemputan" })
      ).not.toBeVisible({ timeout: 5000 });
    }

    // Klik filter Penjemputan (sekarang = 0)
    const penjemputanFilter = page.getByRole("button", { name: /^Penjemputan \(/ });
    await penjemputanFilter.click();

    // Verifikasi 1: Tidak ada blank screen — heading driver masih tampil
    await expect(page.getByRole("heading", { name: /Halo,/i })).toBeVisible();

    // Verifikasi 2: Pesan empty state spesifik tampil
    await expect(
      page.getByText("Tidak ada tugas penjemputan di sesi ini"),
    ).toBeVisible();

    // Verifikasi 3: Tidak ada kartu penjemputan yang muncul
    await expect(page.locator("article")).toHaveCount(0);

    // Verifikasi 4: Tab navigasi masih tampil (halaman tidak rusak)
    await expect(page.getByRole("button", { name: /Riwayat Tugas Selesai/i })).toBeVisible();
  });
});
