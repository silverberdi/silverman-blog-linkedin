import { spawn } from "node:child_process";
import process from "node:process";
import { chromium } from "playwright";

const port = 4175;
const baseUrl = `http://127.0.0.1:${port}`;
const surfaces = [
  ["nav-inicio", "Inicio"],
  ["nav-calendario", "Calendario"],
  ["nav-articulos", "Artículos"],
  ["nav-drafts-ia", "Borradores IA"],
  ["nav-backlog", "Reserva"],
  ["nav-sistema", "Sistema"],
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
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {
      // The Vite server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Vite server did not start at ${baseUrl}`);
}

async function assertLayout(page, label) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const overflow = {
      document: root.scrollWidth > window.innerWidth + 1,
      body: body.scrollWidth > window.innerWidth + 1,
    };
    const clipped = [...document.querySelectorAll("button, [role=button], h1, h2, h3")]
      .filter((element) => {
        const style = getComputedStyle(element);
        return (
          element.getClientRects().length > 0 &&
          element.scrollWidth > element.clientWidth + 1 &&
          style.overflow !== "hidden" &&
          style.textOverflow !== "ellipsis" &&
          style.whiteSpace !== "nowrap" &&
          !element.classList.contains("truncate") &&
          !element.closest('[data-testid="app-header"]')
        );
      })
      .slice(0, 10)
      .map((element) => element.textContent?.trim().slice(0, 60));
    const navButtons = [...document.querySelectorAll('[data-testid^="nav-"]')]
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0);
    const overlap = navButtons.some((a, index) =>
      navButtons.slice(index + 1).some((b) =>
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
      ),
    );
    const selected = document.querySelector('[data-testid^="nav-"][aria-current="page"]');
    const selectedStyle = selected ? getComputedStyle(selected) : null;
    const firstViewportText = document.querySelector("main")?.textContent?.trim() ?? "";
    return {
      overflow,
      clipped,
      overlap,
      selectedReadable: Boolean(selectedStyle && selectedStyle.color !== "rgba(0, 0, 0, 0)"),
      firstViewportText: firstViewportText.slice(0, 300),
    };
  });

  if (result.overflow.document || result.overflow.body) {
    throw new Error(`${label}: horizontal overflow detected`);
  }
  if (result.clipped.length) {
    throw new Error(`${label}: clipped text detected: ${result.clipped.join(" | ")}`);
  }
  if (result.overlap) {
    throw new Error(`${label}: primary navigation controls overlap`);
  }
  if (!result.selectedReadable) {
    throw new Error(`${label}: selected navigation state is unreadable`);
  }
  if (result.firstViewportText.length < 20) {
    throw new Error(`${label}: first viewport is unexpectedly empty`);
  }
}

await waitForServer();
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
  for (const [testId, label] of surfaces) {
    await page.getByTestId(testId).click();
    await page.waitForTimeout(100);
    await assertLayout(page, `${label} @ 390x844`);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [testId, label] of surfaces) {
    await page.getByTestId(testId).click();
    await page.waitForTimeout(100);
    await assertLayout(page, `${label} @ 1280x900`);
  }
  console.log("Responsive layout audit passed: migrated surfaces have no overflow, clipping, nav overlap, unreadable selection, or empty first viewport.");
} finally {
  await browser.close();
  stopServer();
}
