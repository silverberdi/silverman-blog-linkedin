import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import process from "node:process";
import { chromium } from "playwright";

const port = 4176;
const baseUrl = `http://127.0.0.1:${port}`;
const outputDir = join(process.cwd(), "../../docs/operations/visual-qa/us118-126");
const evidenceMode = process.env.VITE_VISUAL_QA_EMPTY === "true" ? "empty" : "healthy";
const surfaces = [
  ["nav-inicio", "inicio"],
  ["nav-calendario", "calendario"],
  ["nav-articulos", "articulos"],
  ["nav-drafts-ia", "borradores-ia"],
  ["nav-backlog", "reserva"],
  ["nav-sistema", "sistema"],
];
const viewports = [
  [390, 844, "mobile"],
  [1280, 900, "desktop"],
];

const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", String(port)], {
  env: { ...process.env, VITE_VISUAL_QA: "true" },
  stdio: "ignore",
});
const stopServer = () => server.kill("SIGTERM");
process.on("exit", stopServer);

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(baseUrl)).ok) return;
    } catch {
      // Vite is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Vite server did not start at ${baseUrl}`);
}

mkdirSync(outputDir, { recursive: true });
await waitForServer();
const browser = await chromium.launch({ headless: true });
const manifest = [];
try {
  const page = await browser.newPage();
  for (const [width, height, viewport] of viewports) {
    await page.setViewportSize({ width, height });
    await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
    for (const [testId, surface] of surfaces) {
      await page.getByTestId(testId).click();
      await page.waitForTimeout(100);
      const filename = `${surface}-${evidenceMode}-${viewport}.png`;
      await page.screenshot({ path: join(outputDir, filename), fullPage: false });
      manifest.push({ surface, viewport, width, height, file: filename });
    }
  }
} finally {
  await browser.close();
  stopServer();
}

writeFileSync(
  join(outputDir, "README.md"),
  [
    "# US-118–126 responsive visual evidence",
    "",
    `Generated locally in ${evidenceMode} mode with VITE_VISUAL_QA=true on ${new Date().toISOString()}. These screenshots use deterministic local mock data and are not production/UAT evidence.`,
    "",
    ...manifest.map((item) => `- \`${item.file}\`: ${item.surface}, ${item.width}×${item.height}`),
    "",
  ].join("\n"),
);
console.log(`Captured ${manifest.length} responsive visual evidence screenshots in ${outputDir}`);
