import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const requiredFiles = [
  "tailwind.config.cjs",
  "postcss.config.cjs",
  "src/styles/tailwind.css",
  "src/components/ui.tsx",
];

const missing = requiredFiles.filter((file) => !existsSync(join(root, file)));
if (missing.length > 0) {
  console.error(`Missing visual-system files: ${missing.join(", ")}`);
  process.exit(1);
}

const consoleCss = readFileSync(join(root, "src/styles/console.css"), "utf8");
const tailwindCss = readFileSync(join(root, "src/styles/tailwind.css"), "utf8");
const uiSource = readFileSync(join(root, "src/components/ui.tsx"), "utf8");
const dockerfile = readFileSync(join(root, "Dockerfile"), "utf8");
const migratedShellFiles = [
  "src/components/AppShell.tsx",
  "src/components/PrimaryNav.tsx",
  "src/components/AccountMenu.tsx",
  "src/components/ConfigBlockedScreen.tsx",
];
const forbiddenLegacyClassPatterns = [
  /className=["'`][^"'`]*(console-shell|console-layout|console-main|app-bar|brand-lockup|primary-nav-item|account-menu-trigger|session-strip|toolbar-session)/,
  /className=\{`[^`]*(console-shell|console-layout|console-main|app-bar|brand-lockup|primary-nav-item|account-menu-trigger|session-strip|toolbar-session)/,
];

const checks = [
  {
    ok: consoleCss.includes("LEGACY_CONSOLE_CSS_BASELINE"),
    message: "console.css must keep the US-118 legacy baseline marker.",
  },
  {
    ok: consoleCss.includes('@import "./tailwind.css";'),
    message: "console.css must import Tailwind before legacy selectors.",
  },
  {
    ok: tailwindCss.includes("@tailwind base") && tailwindCss.includes("@tailwind utilities"),
    message: "tailwind.css must include Tailwind layers.",
  },
  {
    ok: uiSource.includes("export function Button") && uiSource.includes("export function OperationalAlert"),
    message: "ui.tsx must expose reusable Tailwind primitives.",
  },
  {
    ok:
      dockerfile.includes("tailwind.config.cjs") &&
      dockerfile.includes("postcss.config.cjs"),
    message:
      "Dockerfile must copy tailwind.config.cjs and postcss.config.cjs into the Vite build stage.",
  },
  ...migratedShellFiles.map((file) => {
    const source = readFileSync(join(root, file), "utf8");
    return {
      ok: !forbiddenLegacyClassPatterns.some((pattern) => pattern.test(source)),
      message: `${file} must not use retired shell legacy className selectors after US-119 migration.`,
    };
  }),
];

const failed = checks.filter((check) => !check.ok);
if (failed.length > 0) {
  failed.forEach((check) => console.error(check.message));
  process.exit(1);
}

console.log("Visual-system audit passed: Tailwind foundation and legacy baseline are present.");
