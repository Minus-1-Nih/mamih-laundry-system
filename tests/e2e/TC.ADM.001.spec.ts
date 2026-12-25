import { test, expect, type Page } from "@playwright/test";

/**
 * PBI-ADM-01: Autentikasi Admin
 * Test Case ID: TC.ADM.001
 * Skenario: Positive & Negative
 * Deskripsi: Admin dapat masuk lewat /masuk/admin dengan kredensial valid dan
 *            identitas profilnya tampil; kata sandi salah ditolak tanpa berpindah halaman.
 */

test.describe.configure({ timeout: 90_000 });

async function loginAsAdmin(page: Page) {
  await page.goto("/masuk/admin");
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Kata sandi", { exact: true }).fill("admin123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "Dashboard operasional" }),
  ).toBeVisible();
}

test.describe("TC.ADM.001 - Autentikasi admin melalui /masuk/admin", () => {
  test("Positive: admin valid masuk ke /admin dan identitas profil tampil", async ({
    page,
  }) => {
    // --- Step 1: Masuk dengan akun Admin seed (Nadia) ---
    await loginAsAdmin(page);

    // --- Step 2: Pastikan berada di dashboard, bukan halaman lain ---
    await expect(page).toHaveURL(/\/admin$/);

    // --- Step 3: Buka menu profil dan periksa identitasnya ---
    // Dua instance UserMenu dirender (header desktop dan shell mobile);
    // ambil yang benar-benar tampil di viewport project ini.
    const menu = page
      .locator("details")
      .filter({ hasText: "nadia@laundria.id" })
      .filter({ visible: true });

    await menu.locator("summary").click();

    await expect(menu.getByText("nadia@laundria.id")).toBeVisible();
    await expect(menu.getByText("Admin Nadia").last()).toBeVisible();
    await expect(menu.getByText("Admin", { exact: true }).last()).toBeVisible();
  });

  test("Negative: kata sandi salah ditolak dan tetap di /masuk/admin", async ({
    page,
  }) => {
    // --- Step 1: Buka halaman masuk admin ---
    await page.goto("/masuk/admin");

    // --- Step 2: Isi username benar dengan kata sandi salah ---
    await page.getByLabel("Username", { exact: true }).fill("admin");
    await page.getByLabel("Kata sandi", { exact: true }).fill("salah-total");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();

    // --- Step 3: Tetap di halaman masuk, bukan diarahkan ke /admin ---
    await expect(page).toHaveURL(/\/masuk\/admin/);
    await expect(
      page.getByRole("heading", { name: "Masuk sebagai Admin." }),
    ).toBeVisible();

    // --- Step 4: Pesan peringatan kesalahan tampil ---
    // Di-scope ke form: Next.js juga merender route announcer ber-role alert.
    const alert = page.locator("form").getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toContainText("Kata sandi belum tepat.");
  });
});
