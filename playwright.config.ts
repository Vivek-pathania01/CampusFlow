import { defineConfig } from "@playwright/test";

export default defineConfig({
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3198",
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: {
    command: "npm run start -- -p 3198 -H 127.0.0.1",
    url: "http://127.0.0.1:3198",
    env: {
      SITE_URL: "http://127.0.0.1:3198",
      ...(process.env.CAMPUS_TEST_USERS
        ? {}
        : { SUPABASE_URL: "", SUPABASE_PUBLISHABLE_KEY: "" }),
    },
  },
});
