import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-05: Riwayat & Daftar Pesanan
 * Test Case ID: TC.ADM.005
 * Skenario: Positive & Negative
 * Deskripsi: Tabel pesanan operasional tampil dengan rekap jumlah dan dapat
 *            difilter per zona Z1-Z3; kode yang tidak terdaftar menghasilkan
 *            empty state yang informatif, bukan layar kosong atau error.
 *
 * Catatan: rekap pendapatan bulanan ada di /admin/laporan yang masih berstatus
 * ComingSoon, sehingga verifikasi diarahkan ke daftar pesanan + filter zona.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("TC.ADM.005 - Daftar pesanan dan filter zona", () => {
  test("Positive: tabel rekap tampil dan filter zona Z1-Z3 bekerja", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // --- Step 1: Buka menu Pesanan ---
    await page.goto("/admin/pesanan");
    await expect(
      page.getByRole("heading", { name: "Kelola pesanan" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Pesanan operasional" }),
    ).toBeVisible();

    // --- Step 2: Rekap jumlah pesanan yang ditampilkan ---
    await expect(
      page.getByText(/Menampilkan \d+ dari \d+ pesanan/),
    ).toBeVisible();

    const zone = page.getByLabel("Filter zona");

    // --- Step 3: Filter Z1 (Sukabirus) ---
    await zone.selectOption("Z1");
    await expect(
      page
        .getByText("Z1-261104-001", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(page.getByText("Z2-261104-003", { exact: true })).toHaveCount(0);

    // --- Step 4: Filter Z2 (Sukapura) ---
    await zone.selectOption("Z2");
    await expect(
      page
        .getByText("Z2-261104-003", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(page.getByText("Z1-261104-001", { exact: true })).toHaveCount(0);

    // --- Step 5: Filter Z3 (Ciganitri) ---
    await zone.selectOption("Z3");
    await expect(
      page
        .getByText("Z3-261104-004", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(page.getByText("Z1-261104-001", { exact: true })).toHaveCount(0);

    // --- Step 6: Atur ulang mengembalikan seluruh zona ---
    await page.getByRole("button", { name: "Atur ulang" }).click();
    await expect(
      page
        .getByText("Z1-261104-001", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await expect(
      page
        .getByText("Z2-261104-003", { exact: true })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });

  test("Negative: kode pesanan tidak terdaftar menampilkan empty state", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan");

    // --- Step 1: Cari kode yang tidak ada di seed ---
    await page.getByLabel("Cari pesanan").fill("Z1-261104-999");

    // --- Step 2: Empty state informatif, bukan layar kosong ---
    await expect(page.getByText("Pesanan tidak ditemukan")).toBeVisible();
    await expect(
      page.getByText("Coba ubah kata kunci atau filter yang dipakai."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reset filter" }),
    ).toBeVisible();

    // --- Step 3: Halaman tetap utuh dan tidak ada baris pesanan tersisa ---
    await expect(
      page.getByRole("heading", { name: "Kelola pesanan" }),
    ).toBeVisible();
    await expect(page.getByText(/^Z[123]-\d{6}-\d{3}$/)).toHaveCount(0);
  });
});
