import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://127.0.0.1:4178",
    viewport: { width: 390, height: 844 },
    timezoneId: "Asia/Yekaterinburg",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4178 --strictPort",
    url: "http://127.0.0.1:4178",
    reuseExistingServer: false,
    env: { VITE_DEMO_MODE: "true", VITE_API_BASE_URL: "" },
  },
  reporter: "list",
});
