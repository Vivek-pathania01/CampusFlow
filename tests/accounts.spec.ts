import { test, expect, type Page } from "@playwright/test";

// Only run against a dedicated test project. Never embed account credentials.
const credentials = JSON.parse(process.env.CAMPUS_TEST_USERS || "[]") as {
  email: string;
  password: string;
}[];
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function login(p: Page, index: number) {
  await p.goto("/auth");
  await p.locator("[name=email]").fill(credentials[index].email);
  await p.locator("[name=password]").fill(credentials[index].password);
  await button(p, "Sign in").click();
  await expect(button(p, "Student profile")).toBeVisible({ timeout: 15000 });
}
test.skip(
  credentials.length !== 3,
  "Set CAMPUS_TEST_USERS to three dedicated accounts for live tests",
);
test("two students, one seat, a promotion and a single attendance record", async ({
  browser,
}) => {
  test.setTimeout(120000);
  const pages = await Promise.all([0, 1, 2].map(() => browser.newPage()));
  const [host, a, b] = pages;
  const title = "Test workshop " + Date.now();
  try {
    await Promise.all(pages.map(login));
    await button(host, "Hosting").click();
    await button(host, "Host an event").click();
    const form = host.locator("dialog form");
    for (const [key, value] of Object.entries({
      title,
      club: "Test club",
      date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
      time: "14:00",
      location: "Test venue",
      capacity: "1",
      description: "Temporary test",
    }))
      await form.locator("[name=" + key + "]").fill(value);
    await button(host, "Publish event").click();
    await expect(button(host, title)).toBeVisible();
    await Promise.all(
      [a, b].map(async (p) => {
        await p.reload();
        await button(p, title).click();
        await expect(button(p, "Edit event")).toHaveCount(0);
        await expect(button(p, "Register for free")).toBeVisible();
      }),
    );
    await Promise.all(
      [a, b].map((p) => button(p, "Register for free").click()),
    );
    await Promise.all(
      [a, b].map((p) => expect(p.getByText("0 spots left")).toBeVisible()),
    );
    const [first, last] = (await button(a, "Registered · Cancel").count())
      ? [a, b]
      : [b, a];
    await button(last, "Join waitlist").click();
    await expect(button(last, "Leave waitlist")).toBeVisible();
    await button(first, "Registered · Cancel").click();
    await button(first, "Confirm cancellation").click();
    await expect(button(first, "Join waitlist")).toBeVisible();
    await last.reload();
    await button(last, "My Events").click();
    await button(last, title).click();
    const ticket = await last.locator(".pass code").innerText();
    await expect(last.getByAltText("Check-in QR code")).toBeVisible();
    await button(last, "Find teammates").click();
    await last.locator("[name=skills]").fill("Design");
    await last.locator("[name=contact]").fill("@test");
    await button(last, "Post to team board").click();
    await button(last, "Remove my post").click();
    await expect(button(last, "Post to team board")).toBeVisible();
    await host.reload();
    await button(host, "Hosting").click();
    await button(host, title).click();
    await button(host, "Check in").click();
    await host.locator("[name=ticket]").fill(ticket);
    await button(host, "Check ticket").click();
    await expect(host.locator("dialog [role=status]")).toHaveText("Checked in");
    await button(host, "Check ticket").click();
    await expect(host.locator("dialog [role=status]")).toHaveText(
      "Already checked in",
    );
    await button(host, "Close").click();
    await button(first, "Close").click();
    await button(first, "Save " + title).click();
    await expect(button(first, "Unsave " + title)).toBeVisible();
    await button(host, title).click();
    await button(host, "Edit event").click();
    await button(host, "Cancel event").click();
    await button(host, "Confirm event cancellation").click();
    await expect(
      host.getByRole("article").filter({ hasText: title }),
    ).toContainText("Cancelled");
    await first.reload();
    await button(first, "Saved").click();
    await expect(button(first, title)).toBeVisible();
    await button(first, "Student profile").click();
    await button(first, "Sign out").click();
    await expect(first.getByRole("link", { name: "Sign in" })).toBeVisible();
  } finally {
    await Promise.all(pages.map((p) => p.close()));
  }
});
