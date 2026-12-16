import { test, expect, type Page } from "@playwright/test";

async function signInWithCredentials(page: Page, email: string, password = "Password@123") {
  await page.goto("/login");
  await expect(page.getByText("Institutional Portal Sign In")).toBeVisible();
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
}

test.describe("College Web App — Multi-Role E2E Journeys", () => {
  test("Landing page shows campus UI, branches (CV, AI & DS), and top-left Login", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await page.goto("/");
    await expect(page.getByRole("link", { name: /Login/i }).first()).toBeVisible();
    await expect(page.getByText("AI & DS").first()).toBeVisible();
    await expect(page.getByText("CV").first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("Student login, Results (VTU All Branches & Notifications), Fees, and RBAC route guard", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await signInWithCredentials(page, "aarav.4ge23cs001@gecmh.ac.in");
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.getByText(/Welcome, Aarav Gowda/i)).toBeVisible();

    // Navigate to Results & inspect VTU tabs
    await page.goto("/student/results");
    await expect(page.getByText("Results, Internal Marks & VTU Circulars")).toBeVisible();
    await page.getByRole("tab", { name: /VTU Semester Results/i }).click();
    await expect(page.locator("#vtu-branch")).toBeVisible();
    await expect(page.locator("#vtu-semester option")).toHaveCount(8);
    await page.getByRole("tab", { name: /VTU Notifications/i }).click();
    await expect(page.getByText(/Live VTU Examination & Result Notifications/i)).toBeVisible();

    // Navigate to Fees (old + new fee details always accessible)
    await page.goto("/student/fees");
    await expect(page.getByText(/Fee Ledger|Fee Summary|Fees/i).first()).toBeVisible();

    // Direct URL access to admin portal is blocked
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/unauthorized/);
    expect(pageErrors).toEqual([]);
  });

  test("Teacher login, Mark Attendance, and Internal Marks & Grades portal", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await signInWithCredentials(page, "prof.sharma@gecmh.ac.in");
    await expect(page).toHaveURL(/\/teacher\/dashboard/);

    await page.goto("/teacher/attendance/mark");
    await expect(page.getByText(/Student Attendance Sheet/i)).toBeVisible();

    await page.goto("/teacher/results");
    await expect(page.getByRole("heading", { name: /Internal Marks & Grade Upload/i })).toBeVisible();
    await expect(page.locator("#im-format option")).toHaveCount(7);
    await expect(page.locator("#im-grade option")).toHaveCount(9);
    expect(pageErrors).toEqual([]);
  });

  test("Administrator login, Departments (CV / AI & DS), and Add Student (Semesters 1–8)", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));

    await signInWithCredentials(page, "admin@gecmh.ac.in");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByText("Administration Overview")).toBeVisible();

    await page.goto("/admin/departments");
    await expect(page.getByText("AI & DS").first()).toBeVisible();
    await expect(page.getByText("CV").first()).toBeVisible();

    await page.goto("/admin/students/new");
    await expect(page.getByLabel(/Semester \(1–8\)/i)).toBeVisible();
    await expect(page.locator("#stu-sem option")).toHaveCount(8);
    expect(pageErrors).toEqual([]);
  });
});
