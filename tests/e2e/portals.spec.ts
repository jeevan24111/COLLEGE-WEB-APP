import { test, expect } from "@playwright/test";

test.describe("College Web App — Multi-Role E2E Journeys", () => {
  test("Student login, attendance check, and route guard enforcement", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Institutional Portal Sign In")).toBeVisible();

    await page.getByRole("button", { name: /Aarav Gowda/i }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.getByText(/Welcome, Aarav Gowda/i)).toBeVisible();
    await expect(page.getByText(/Attendance Shortage Alert/i)).toBeVisible();

    // Direct URL access to admin portal is blocked
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/unauthorized/);
  });

  test("Teacher login and attendance marking workflow", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Dr. Rajesh Sharma/i }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/teacher\/dashboard/);
    await page.getByRole("link", { name: "Mark Attendance" }).first().click();
    await expect(page).toHaveURL(/\/teacher\/attendance\/mark/);
    await expect(page.getByText(/Student Attendance Sheet/i)).toBeVisible();
  });

  test("Administrator login and institutional overview", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Smt. Deepa Deshpande/i }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByText("Administration Overview")).toBeVisible();
  });
});

