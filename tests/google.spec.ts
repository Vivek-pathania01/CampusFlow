import { expect, test } from "@playwright/test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

// Test the real Next.js form and Supabase client without signing into Google.
// Only the provider availability and consent response are simulated.
test("Google login follows provider availability and handles cancelled consent", async ({
  page,
}) => {
  let enabled = false;
  let request: URL | undefined;
  const origin = "http://127.0.0.1:3199";
  const provider = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname === "/auth/v1/settings") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ external: { google: enabled } }));
      return;
    }
    if (url.pathname === "/auth/v1/authorize") {
      request = url;
      res.writeHead(302, {
        Location: origin + "/auth/callback?error=access_denied",
      });
      res.end();
      return;
    }
    res.writeHead(404).end();
  });
  provider.listen(0, "127.0.0.1");
  await once(provider, "listening");
  const address = provider.address();
  if (!address || typeof address === "string")
    throw Error("Test provider did not start");
  const server = spawn(
    process.execPath,
    [
      require.resolve("next/dist/bin/next"),
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3199",
    ],
    {
      env: {
        ...process.env,
        SUPABASE_URL: "http://127.0.0.1:" + address.port,
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_local_fixture",
        GOOGLE_AUTH_ENABLED: "auto",
        SITE_URL: origin,
      },
      windowsHide: true,
    },
  );
  try {
    await expect
      .poll(
        async () =>
          fetch(origin + "/auth")
            .then((r) => r.ok)
            .catch(() => false),
        { timeout: 12000 },
      )
      .toBe(true);
    await page.goto(origin + "/auth");
    const google = page.getByRole("button", { name: "Continue with Google" });
    await expect(google).toHaveCount(0);
    enabled = true;
    await page.reload();
    await expect(google).toBeVisible();
    await page.getByRole("button", { name: "Create account" }).click();
    await google.click();
    await expect(page.locator("form [role=alert]")).toContainText(
      "Google sign-in wasn’t completed",
    );
    expect(request?.searchParams.get("provider")).toBe("google");
    expect(request?.searchParams.get("redirect_to")).toBe(
      origin + "/auth/callback",
    );
    expect(request?.searchParams.get("code_challenge")).toBeTruthy();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await expect(google).toHaveCount(0);
  } finally {
    server.kill();
    provider.closeAllConnections();
    provider.close();
  }
});
