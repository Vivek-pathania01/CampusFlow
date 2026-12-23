import { test, expect, type Page } from "@playwright/test";
import { soonestFirst } from "../app/catalog";

test("sort events by date and time across noon and midnight", () => {
  const day = "2027-01-01";
  const events = ["12:00 PM", "1:15 PM", "12:01 AM", "11:59 AM"].map(
    (time) => ({ date: day, time }),
  );
  events.unshift({ date: "2027-01-02", time: "12:00 AM" });
  expect(events.sort(soonestFirst).map((e) => e.time)).toEqual([
    "12:01 AM",
    "11:59 AM",
    "12:00 PM",
    "1:15 PM",
    "12:00 AM",
  ]);
});

test("the sign-in form uses POST before JavaScript loads", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto("/auth");
    await expect(page.locator("form.authBox")).toHaveAttribute(
      "method",
      "post",
    );
  } finally {
    await page.close();
  }
});

const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });

test("browse, filter and require authentication to save", async ({ page }) => {
  await page.goto("/");
  await button(page, "Next event").click();
  await expect(page.locator("h1")).toHaveText("Hack the Campus");
  await button(page, "Sports").click();
  await expect(page.getByRole("article").first()).toContainText("Sports");
  await button(page, "All events").click();
  await page.getByRole("searchbox").fill("Hack the Campus");
  await button(page, "Save Hack the Campus").click();
  await expect(page.locator("h1")).toHaveText("Welcome back");
  await button(page, "Create account").click();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await button(page, "Sign in").click();
  await button(page, "Forgot password?").click();
  await expect(button(page, "Send reset link")).toBeVisible();
});

test("mobile event details, waitlist, clubs and filters", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await button(page, "Robotics Bootcamp").click();
  await expect(button(page, "Join waitlist")).toBeVisible();
  await button(page, "Close").click();
  await button(page, "Filters").click();
  await page.getByRole("checkbox").check();
  await button(page, "Apply filters").click();
  await expect(button(page, "Robotics Bootcamp")).toHaveCount(0);
  await button(page, "Clubs").click();
  await page.getByText("Art Circle").click();
  await expect(page.getByRole("dialog")).toContainText("Canvas & Coffee");
});

test("a callback without a code cannot establish a session", async ({
  page,
}) => {
  await page.goto("/auth/callback?next=https://example.org");
  expect(new URL(page.url()).pathname).toBe("/auth");
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "invalid or expired",
  );
});
