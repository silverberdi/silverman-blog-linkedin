import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (file) => readFileSync(join(root, file), "utf8");
const navigation = read("src/components/PrimaryNav.tsx");
const workAreas = read("src/models/workArea.ts");
const css = read("src/styles/console.css");

const requiredRoutes = [
  "nav-inicio",
  "nav-calendario",
  "nav-articulos",
  "nav-drafts-ia",
  "nav-backlog",
  "nav-sistema",
];
const missingRoutes = requiredRoutes.filter((testId) => {
  const area = testId.slice("nav-".length);
  return !navigation.includes("workAreaTestId(area)") || !workAreas.includes(`"${area}"`);
});

// These selectors controlled the pre-Tailwind page shells. FullCalendar's
// internal `.calendar-cell` styles are intentionally not part of this guard.
const retiredPageSelectors = [
  /^\.calendar-local-toolbar\s*\{/m,
  /^\.calendar-frame\s*\{/m,
  /^\.calendar-edge-control\s*\{/m,
  /^\.articulos-[a-z-]+\s*\{/m,
  /^\.sistema-[a-z-]+\s*\{/m,
  /^\.recovery-label\s*\{/m,
  /^\.recovery-inspect-fields\s*\{/m,
];
const staleSelectors = retiredPageSelectors.filter((pattern) => pattern.test(css));

if (missingRoutes.length || staleSelectors.length) {
  if (missingRoutes.length) {
    console.error(`Missing primary navigation test ids: ${missingRoutes.join(", ")}`);
  }
  if (staleSelectors.length) {
    console.error("Retired page selectors remain in console.css:", staleSelectors.map(String).join(", "));
  }
  process.exit(1);
}

console.log("Responsive surface audit passed: primary routes are registered and retired page shells are absent.");
