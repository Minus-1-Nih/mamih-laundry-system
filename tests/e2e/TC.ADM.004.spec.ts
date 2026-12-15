import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-04: Manajemen Sesi Operasional
 * Test Case ID: TC.ADM.004
 * Skenario: Positive & Negative
 * Deskripsi: Admin dapat melihat konfigurasi dua sesi operasional dan menyaring
 *            pesanan per sesi; pesanan yang melewati jam operasional ditandai terlambat.
 *
 * Catatan: jam sesi mengikuti seed aplikasi (penjemputan 12.00-21.00,
 * pengantaran 18.00-22.00 WIB), bukan angka tetap di dokumen uji.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("TC.ADM.004 - Manajemen sesi operasional", () => {
  test("Positive: dua sesi operasional tampil dengan jam dan batas konfirmasinya", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // --- Step 1: Buka menu kelola sesi (Pengaturan) ---
    await page.goto("/admin/pengaturan");
    await expect(
      page.getByRole("heading", { name: "Pengaturan sesi operasional" }),
    ).toBeVisible();

    // --- Step 2: Kedua sesi dikelompokkan sebagai kartu terpisah ---
    await expect(
      page.getByRole("heading", { name: "Penjemputan" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pengantaran" }),
    ).toBeVisible();

    // --- Step 3: Jam dan batas konfirmasi sesuai seed ---
    await expect(page.locator("#pickup-start")).toHaveValue("12:00");
    await expect(page.locator("#pickup-end")).toHaveValue("21:00");
    await expect(page.locator("#pickup-cutoff")).toHaveValue("16:00");
    await expect(page.locator("#delivery-start")).toHaveValue("18:00");
    await expect(page.locator("#delivery-end")).toHaveValue("22:00");
    await expect(page.locator("#delivery-cutoff")).toHaveValue("16:00");

    // --- Step 4: Aksi simpan tersedia ---
    await expect(
      page.getByRole("button", { name: "Simpan", exact: true }),
    ).toBeVisible();
  });

  test("Positive: daftar pesanan dapat disaring per sesi penjemputan dan pengantaran", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // --- Step 1: Buka kelola pesanan ---
    await page.goto("/admin/pesanan");
    await expect(
      page.getByRole("heading", { name: "Kelola pesanan" }),
    ).toBeVisible();

    const list = page
      .locator("section")
      .filter({ hasText: "Pesanan operasional" });

    // --- Step 2: Saring sesi penjemputan -> hanya status pra-pengantaran ---
    await page.getByLabel("Filter sesi").selectOption("pickup");
    await expect(
      list
        .getByText("Menunggu Penjemputan", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      list.getByText("Siap Diantar", { exact: true }),
    ).toHaveCount(0);
    await expect(list.getByText("Selesai", { exact: true })).toHaveCount(0);
    await expect(
      page.getByText(/Menampilkan \d+ dari \d+ pesanan/),
    ).toBeVisible();

    // --- Step 3: Saring sesi pengantaran -> hanya status pasca-penjemputan ---
    await page.getByLabel("Filter sesi").selectOption("delivery");
    await expect(
      list
        .getByText("Siap Diantar", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      list.getByText("Menunggu Penjemputan", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText(/Menampilkan \d+ dari \d+ pesanan/),
    ).toBeVisible();
  });

  test("Negative: pesanan yang melewati jam operasional ditandai terlambat", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan");

    const list = page
      .locator("section")
      .filter({ hasText: "Pesanan operasional" });

    // --- Step 1: Aktifkan filter "Perlu perhatian" ---
    const attention = page.getByRole("button", { name: /Perlu perhatian/ });
    await attention.click();
    await expect(attention).toHaveAttribute("aria-pressed", "true");

    // --- Step 2: Indikator keterlambatan muncul pada baris yang melewati jadwal ---
    // Demo clock 14.00 WIB; pesanan jadwal 12.00/13.00 sudah lewat.
    // Tabel desktop menampilkan durasi tertahan; daftar mobile hanya
    // menampilkan label status + teks sr-only "Terlambat dijemput".
    if (test.info().project.name === "chromium") {
      await expect(
        page
          .getByText(/^\d+ jam tertahan$/)
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
    }
    await expect(page.getByText("Terlambat dijemput").first()).toBeAttached();

    // --- Step 3: Hanya pesanan bermasalah yang tersisa (yang sedang dicuci tidak) ---
    await expect(list.getByText("Sedang Dicuci", { exact: true })).toHaveCount(0);
  });
});
