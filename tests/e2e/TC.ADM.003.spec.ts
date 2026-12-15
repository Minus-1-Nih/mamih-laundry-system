import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-03: Quick Order WhatsApp & Auto-Zone Prediction
 * Test Case ID: TC.ADM.003
 * Skenario: Positive & Negative
 * Deskripsi: Pesan template WhatsApp di-parse otomatis, zona diprediksi dari nama
 *            kelurahan, kode unik Z1-YYMMDD-NNN dibuat, dan pesanan tersimpan.
 *            Pesan acak atau tidak lengkap ditolak dengan pesan validasi.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

const validMessage = `PESANAN LAUNDRY
Nama: Siti Aminah
No HP: 0812-9999-0001
Layanan: Cuci Kering Setrika
Paket: Reguler
Zona: Sukabirus
Patokan: Kos Melati, Jl. Sukabirus No. 21
Jadwal: 4 Nov, 14:30
Catatan: Pagar biru, dekat warung`;

test.describe("TC.ADM.003 - Input pesanan cepat dari template WhatsApp", () => {
  test("Positive: template lengkap diparse, zona Z1 diprediksi, kode dibuat dan tersimpan", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // --- Step 1: Buka fitur Input Pesanan ---
    await page.goto("/admin/pesanan/baru");
    await expect(
      page.getByRole("heading", { name: "Input pesanan" }),
    ).toBeVisible();

    // --- Step 2: Tempel template WhatsApp lengkap ---
    await page.getByLabel("Pesan WhatsApp pelanggan").fill(validMessage);
    await page.getByRole("button", { name: "Parse pesan" }).click();

    // --- Step 3: Variabel terekstrak otomatis ---
    await expect(
      page.getByRole("heading", { name: "Hasil parsing" }),
    ).toBeVisible();
    // Label Field menyertakan tanda "*" (aria-hidden), jadi jangan pakai exact.
    await expect(page.getByLabel("Nama pelanggan")).toHaveValue("Siti Aminah");
    await expect(page.getByLabel("Nomor HP")).toHaveValue("0812-9999-0001");
    // Parser menormalkan alias "Cuci Kering Setrika" ke label katalog.
    await expect(page.getByLabel("Jenis layanan")).toHaveValue("Cuci Setrika");

    // --- Step 4: "Sukabirus" diprediksi menjadi zona Z1 ---
    await expect(page.getByLabel("Zona")).toHaveValue("Z1");

    // --- Step 5: Kode unik berformat Z1-YYMMDD-NNN (tanpa "#") ---
    await expect(page.getByText("Kode berikutnya")).toBeVisible();
    const preview = page.getByText(/^Z1-\d{6}-\d{3}$/).first();
    await expect(preview).toBeVisible();
    const previewCode = (await preview.textContent())?.trim() ?? "";
    expect(previewCode).toMatch(/^Z1-\d{6}-\d{3}$/);
    expect(previewCode).not.toContain("#");

    // --- Step 6: Simpan pesanan ---
    await page
      .getByRole("button", { name: "Simpan & generate kode" })
      .click();

    const dialog = page.getByRole("dialog", { name: "Pesanan tersimpan" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Pesanan masuk antrean")).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Kirim konfirmasi via WhatsApp/ }),
    ).toBeVisible();

    const savedCode =
      (await dialog.getByText(/^Z1-\d{6}-\d{3}$/).first().textContent())?.trim() ??
      "";
    expect(savedCode).toBe(previewCode);

    // --- Step 7: Pesanan benar-benar masuk daftar pesanan ---
    await dialog.getByRole("link", { name: "Lihat daftar pesanan" }).click();
    // Anchor `$` penting: /admin/pesanan/baru juga cocok dengan /admin/pesanan.
    await expect(page).toHaveURL(/\/admin\/pesanan$/);

    // Navigasi client-side bisa selesai sebelum React menghidrasi ulang daftar,
    // sehingga isian pencarian bisa ter-reset. Reload dulu agar deterministik.
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Kelola pesanan" }),
    ).toBeVisible();

    const search = page.getByLabel("Cari pesanan");
    await search.fill(savedCode);
    await expect(search).toHaveValue(savedCode);
    await expect(
      page.getByText(savedCode, { exact: true }).filter({ visible: true }).first(),
    ).toBeVisible();
  });

  test("Negative: teks acak tanpa template ditolak", async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan/baru");

    // --- Step 1: Tempel pesan bebas, tanpa pasangan label: nilai ---
    await page
      .getByLabel("Pesan WhatsApp pelanggan")
      .fill("Halo kak, mau cuci baju 3 kg ya. Antar ke kos saya sore ini.");
    await page.getByRole("button", { name: "Parse pesan" }).click();

    // --- Step 2: Sistem menolak dan menjelaskan format yang diharapkan ---
    await expect(
      page.getByText("Pesan tidak mengikuti template").first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Pakai contoh" }),
    ).toBeVisible();

    // --- Step 3: Tombol simpan tidak ditawarkan sama sekali ---
    await expect(
      page.getByRole("button", { name: "Simpan & generate kode" }),
    ).toHaveCount(0);
  });

  test("Negative: template tidak lengkap menonaktifkan tombol simpan", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/admin/pesanan/baru");

    // --- Step 1: Hanya Nama dan No HP, tanpa layanan/zona/patokan/jadwal ---
    await page
      .getByLabel("Pesan WhatsApp pelanggan")
      .fill("PESANAN LAUNDRY\nNama: Budi Santoso\nNo HP: 0812-9999-0002");
    await page.getByRole("button", { name: "Parse pesan" }).click();

    // --- Step 2: Field yang hilang dilaporkan ---
    await expect(page.getByText(/tidak ditemukan/).first()).toBeVisible();

    // --- Step 3: Validasi menahan penyimpanan ---
    await expect(
      page.getByRole("button", { name: "Simpan & generate kode" }),
    ).toBeDisabled();
  });
});
