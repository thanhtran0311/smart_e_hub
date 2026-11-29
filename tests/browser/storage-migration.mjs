import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readSeed } from "../node/seed.mjs";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const base = process.env.DEMO_URL || "http://127.0.0.1:8000";
const seed = await readSeed();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true });
try {
  for (const backend of ["localStorage", "indexedDB"]) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(base + "/data/config.json");
      const expected = await page.evaluate(async ({ seed, backend }) => {
        const { OperationalStore } = await import("/src/infrastructure/store.js");
        const source = new OperationalStore(seed);
        const legacy = structuredClone(source.state);
        Object.assign(legacy.users.find((row) => row.id === "U-04"), { balance: 380000, held: 50000, debt: 1000 });
        Object.assign(legacy.reservations.find((row) => row.id === "RES-P02"), { deposit: 50000, depositStatus: "HELD" });
        Object.assign(legacy.hubs.find((row) => row.id === "H-05"), { offline: true, version: 1, lastTelemetryAt: Date.now() - 480000 });
        legacy.config.params.PARKING_DEPOSIT_VND = 50000;
        const raw = JSON.stringify(legacy);
        if (backend === "localStorage") localStorage.setItem("ehub_state", raw);
        else await (await import("/src/infrastructure/shared-snapshot.js")).sharedSnapshot("ehub_state", raw);
        sessionStorage.setItem("ehub_session_user", "U-04");
        return { reservations: legacy.reservations.map((row) => row.id), sessions: legacy.sessions.map((row) => row.id) };
      }, { seed, backend });

      await page.goto(base + "/#/student/parking-charging");
      for (let attempt = 0; attempt < 2; attempt++) {
        await page.getByRole("heading", { name: "Phương tiện Cá nhân: Đặt chỗ đỗ, Lịch sạc & Phiên sạc", exact: true }).waitFor();
        const persisted = await page.evaluate(async () => navigator.locks.request("ehub_state", async () => ({
          ...JSON.parse(await (await import("/src/infrastructure/shared-snapshot.js")).sharedSnapshot("ehub_state")),
          sessionUserId: sessionStorage.getItem("ehub_session_user"),
        })));
        assert.equal(persisted.sessionUserId, "U-04", backend);
        assert.deepEqual(persisted.reservations.map((row) => row.id), expected.reservations, backend);
        assert.deepEqual(persisted.sessions.map((row) => row.id), expected.sessions, backend);
        assert.equal(persisted.hubs.find((row) => row.id === "H-05").offline, false, backend);
        assert.equal(Object.hasOwn(persisted.config.params, "PARKING_DEPOSIT_VND"), false, backend);
        assert.ok(persisted.users.every((row) => ["balance", "held", "debt"].every((key) => !Object.hasOwn(row, key))), backend);
        assert.ok(persisted.reservations.every((row) => ["deposit", "depositStatus"].every((key) => !Object.hasOwn(row, key))), backend);
        assert.doesNotMatch(await page.locator(".shell").innerText(), /Số dư|tiền cọc|giữ cọc|khấu trừ cọc/);
        if (attempt === 0) await page.reload();
      }
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  }
  console.log("PASS · nâng cấp localStorage/IndexedDB cũ, bỏ ví/cọc và giữ lịch, phiên sạc, tài khoản sau tải lại");
} finally {
  await browser.close();
}
