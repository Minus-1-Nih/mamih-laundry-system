import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-03: Input pesanan
 * Test Case ID: TC.ADM.006
 * Skenario: Positive & Negative
 * Deskripsi: Form pesanan dapat diisi manual tanpa mem-parse pesan WhatsApp.
 *            Saat pesan diparse, zona yang tidak dikenal menyebut nilai aslinya
 *            dan pilihan yang valid, dan layanan yang terbaca sebagian diberi
 *            peringatan.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.describe("TC.ADM.006 - Input pesanan manual dan pesan parser yang jelas", () => {
  test("Positive: form tampil tanpa parse dan pesanan manual tersimpan", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan/baru");

    // --- Step 1: Form langsung tersedia, bukan placeholder "menunggu pesan" ---
    await expect(page.getByRole("heading", { name: "Detail pesanan" })).toBeVisible();
    await expect(page.getByLabel("Nama pelanggan")).toBeVisible();
    await expect(page.getByText("Belum ada pesan yang diparse")).toHaveCount(0);

    // --- Step 2: Isi seluruh field wajib secara manual ---
    await page.getByLabel("Nama pelanggan").fill("Uji Manual");
    await page.getByLabel("Nomor HP").fill("0812-7777-4321");
    await page.getByLabel("Jenis layanan").selectOption({ label: "Cuci Setrika" });
    await page.getByLabel("Zona").selectOption("Z1");
    await page.getByLabel("Patokan alamat").fill("Kos Melati No. 21, patokan pagar hijau");
    await page.getByLabel("Jadwal").fill("14:30");

    // --- Step 3: Kode berikutnya dihitung dari zona yang dipilih ---
    const preview = page.getByText(/^Z1-\d{6}-\d{3}$/).first();
    await expect(preview).toBeVisible();
    const previewCode = (await preview.textContent())?.trim() ?? "";
    expect(previewCode).toMatch(/^Z1-\d{6}-\d{3}$/);

    // --- Step 4: Simpan tanpa pernah menekan "Parse pesan" ---
    await page.getByRole("button", { name: "Simpan & generate kode" }).click();

    const dialog = page.getByRole("dialog", { name: "Pesanan tersimpan" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Pesanan masuk antrean")).toBeVisible();
    await expect(
      dialog.getByText(previewCode, { exact: true }).first(),
    ).toBeVisible();
  });

  test("Negative: zona tak dikenal menyebut nilainya dan pilihan valid", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan/baru");

    await page.getByLabel("Pesan WhatsApp pelanggan").fill(
      [
        "PESANAN LAUNDRY",
        "Nama: Uji Parser",
        "No HP: 0812-9999-0001",
        "Layanan: Cuci Helm",
        "Paket: Reguler",
        "Zona: Bandung",
        "Patokan: Kos Melati No. 21",
        "Jadwal: 4 Nov, 14:30",
      ].join("\n"),
    );
    await page.getByRole("button", { name: "Parse pesan" }).click();

    // --- Verifikasi: nilai yang ditolak ikut ditampilkan ---
    await expect(
      page.getByText(/Zona "Bandung" tidak dikenali/),
    ).toBeVisible();
    await expect(page.getByText(/Z2 Sukapura/).first()).toBeVisible();
    await expect(page.getByText(/Z3 Ciganitri/).first()).toBeVisible();

    // --- Verifikasi: pembacaan sebagian layanan diberi peringatan ---
    await expect(
      page.getByText(/Layanan "Cuci Helm" dibaca sebagai Helm/),
    ).toBeVisible();

    // --- Verifikasi: penyimpanan tetap tertahan ---
    await expect(
      page.getByRole("button", { name: "Simpan & generate kode" }),
    ).toBeDisabled();
  });
});
