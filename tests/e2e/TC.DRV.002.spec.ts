import { test, expect } from "@playwright/test";

/**
 * PBI-DRV-02: Filter & Manajemen Tugas Kurir
 * Test Case ID: TC.DRV.002
 * Skenario: Positive
 * Deskripsi: Sistem menyaring daftar kartu tugas berdasarkan kategori yang dipilih kurir
 * Prekondisi: Kurir berada di halaman /driver. Pada pukul 14.00 (DEMO_NOW) sesi
 *             penjemputan aktif, sedangkan pengantaran baru dibuka pukul 18.00,
 *             sehingga daftar awal berisi tugas Penjemputan.
 */

test.describe("TC.DRV.002 - Penyaringan daftar tugas menggunakan filter chips", () => {
  test.beforeEach(async ({ page }) => {
    // 1. Masuk ke halaman login driver
    await page.goto("/masuk/driver");

    // 2. Isi kredensial driver demo (Rizky - Zona Z1)
    await page.fill("#identifier", "rizky");
    await page.fill("#password", "driver123");
    await page.click('button[type="submit"]');

    // 3. Pastikan sudah berada di halaman /driver
    await expect(page).toHaveURL(/\/driver/);

    // 4. Pastikan ringkasan kedua kategori tetap tampil
    await expect(page.getByText("Tugas Penjemputan", { exact: true })).toBeVisible();
    await expect(page.getByText("Tugas Pengantaran", { exact: true })).toBeVisible();
  });

  test("Menyaring daftar tugas hanya menampilkan kategori Penjemputan saat filter chip Penjemputan diklik", async ({
    page,
  }) => {
    // --- Pre-verifikasi: sebelum difilter, kartu penjemputan ada di layar ---
    const pickupHeadingBefore = page.getByRole("heading", {
      name: "Penjemputan",
      level: 2,
    });
    await expect(pickupHeadingBefore).toBeVisible();

    // --- Langkah 1: Klik tombol filter chip 'Penjemputan' ---
    const pickupFilterChip = page.getByRole("button", {
      name: /^Penjemputan \(/,
    });
    await expect(pickupFilterChip).toBeVisible();
    await pickupFilterChip.click();

    // --- Verifikasi Visual State Filter Chip ---
    // Chip aktif memakai token aksen (bg-accent + text-accent-ink)
    await expect(pickupFilterChip).toHaveClass(/bg-accent/);
    await expect(pickupFilterChip).toHaveClass(/text-accent-ink/);

    // --- Verifikasi Ekspektasi Hasil 1: Bagian Pengantaran tidak ditampilkan ---
    const deliveryHeading = page.getByRole("heading", {
      name: "Pengantaran",
      level: 2,
    });
    await expect(deliveryHeading).not.toBeVisible();

    // --- Verifikasi Ekspektasi Hasil 2: Bagian Penjemputan tetap ditampilkan ---
    await expect(pickupHeadingBefore).toBeVisible();

    // --- Verifikasi Ekspektasi Hasil 3: Seluruh kartu yang tampil hanya berstatus 'Menunggu Penjemputan' ---
    const visibleCards = page.locator("article");
    const count = await visibleCards.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const card = visibleCards.nth(i);
      // Status harus "Menunggu Penjemputan"
      await expect(card.getByText("Menunggu Penjemputan")).toBeVisible();

      // Tidak boleh ada status "Siap Diantar"
      await expect(card.getByText("Siap Diantar")).not.toBeVisible();

      // Tombol aksi awal harus "Ambil Tugas"
      await expect(
        card.getByRole("button", { name: "Ambil Tugas" }),
      ).toBeVisible();
    }
  });

  test("Memilih filter Pengantaran saat belum ada tugas pengantaran menampilkan empty state", async ({
    page,
  }) => {
    // Pada 14.00 sesi pengantaran belum dimulai, jadi hitungannya 0.
    const deliveryFilterChip = page.getByRole("button", {
      name: /^Pengantaran \(/,
    });
    await expect(deliveryFilterChip).toBeVisible();
    await deliveryFilterChip.click();

    // --- Verifikasi: tidak ada kartu penjemputan yang tertinggal ---
    await expect(
      page.getByRole("heading", { name: "Penjemputan", level: 2 }),
    ).not.toBeVisible();
    await expect(page.locator("article")).toHaveCount(0);

    // --- Verifikasi: empty state yang jelas, bukan area kosong ---
    await expect(
      page.getByText("Tidak ada tugas pengantaran di sesi ini"),
    ).toBeVisible();

    // Halaman tetap utuh: heading kurir dan tab navigasi masih tampil
    await expect(page.getByRole("heading", { name: /Halo,/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Daftar Tugas Aktif/i }),
    ).toBeVisible();
  });
});
