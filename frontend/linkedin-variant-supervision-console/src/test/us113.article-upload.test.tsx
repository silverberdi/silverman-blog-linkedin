/**
 * US-113 — Upload Markdown from Artículos.
 */
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { MemoryBearerAuthProvider } from "../api/auth";
import { SupervisionApiClient } from "../api/client";

const NOW = "2026-08-05T18:00:00Z";

const emptyPending = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  linkedin_publication_enabled: true,
  variants: [],
  issues: [],
  integration_failures: [],
};

const emptySchedule = {
  status: "ok",
  observed_at_utc: NOW,
  read_only: false,
  year: 2026,
  month: 8,
  from_utc: "2026-08-01T00:00:00Z",
  to_utc: "2026-08-31T23:59:59Z",
  linkedin_publication_enabled: true,
  items: [] as unknown[],
  issues: [],
};

function previewOk() {
  return {
    status: "preview_ok",
    dry_run: true,
    ok: true,
    normalized_filename: "us113-upload-article.md",
    title: "US-113 Upload Article",
    slug: "us113-upload-article",
    publication_date: "2026-08-05",
    target_intake_location: "blog-posts/ready",
    selected_strategy: "flow_a_staggered",
    campaign_id: "flow-a-2026-08-05-us113-upload-article",
    planned_linkedin_schedule: {
      "executive-recruiter": "2026-08-05T14:00:00Z",
    },
    planned_steps: ["validate_ready", "publish_blog"],
    frontmatter_completion: {
      layout: "system_default",
      date: "operator_calendar",
      image: "flow_a_canonical_image",
    },
  };
}

function fetchFor(opts?: {
  preview?: Record<string, unknown>;
  previewStatus?: number;
  commit?: Record<string, unknown>;
  commitStatus?: number;
}) {
  const mutateSpy = vi.fn();
  const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    if (method !== "GET" && method !== "HEAD") {
      mutateSpy({ url, method, body: init?.body });
    }
    if (url.includes("pending-supervision")) {
      return new Response(JSON.stringify(emptyPending), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("schedule-visibility")) {
      return new Response(JSON.stringify(emptySchedule), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/authority-manager/articles/upload/preview")) {
      return new Response(JSON.stringify(opts?.preview ?? previewOk()), {
        status: opts?.previewStatus ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (url.includes("/authority-manager/articles/upload/commit")) {
      return new Response(
        JSON.stringify(
          opts?.commit ?? {
            ...previewOk(),
            status: "committed",
            dry_run: false,
            mode: "ready_only",
            ok: true,
            timeline: [
              {
                step: "write_ready_intake",
                status: "completed",
                detail: "Left in ready",
              },
            ],
            next_safe_step: "Scheduled scan will process this article.",
          },
        ),
        {
          status: opts?.commitStatus ?? 200,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
    if (url.includes("linkedin/oauth/status")) {
      return new Response(
        JSON.stringify({
          status: "ok",
          connected: true,
          publication_enabled: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  return { fetchImpl, mutateSpy };
}

async function renderConsole(fetchImpl: typeof fetch) {
  const auth = new MemoryBearerAuthProvider();
  auth.setTokenForTests("test-key");
  const client = new SupervisionApiClient(auth, fetchImpl as typeof fetch, "http://worker.test");
  render(
    <App
      client={client}
      initialSessionState="authenticated"
      initialWorkArea="articulos"
    />,
  );
  await waitFor(() => {
    expect(screen.getByTestId("work-area-articulos")).toBeInTheDocument();
  });
}

describe("US-113 Artículos Markdown upload", () => {
  it("exposes Subir Markdown primary action and opens stepper", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor();
    await renderConsole(fetchImpl);
    const uploadBtn = screen.getByTestId("articulos-upload-markdown");
    expect(uploadBtn).toHaveTextContent(/Subir Markdown/i);
    await user.click(uploadBtn);
    expect(screen.getByTestId("article-upload-modal")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-step-file")).toBeInTheDocument();
    expect(screen.getByText(/programado en LinkedIn ≠ publicado en vivo/i)).toBeInTheDocument();
  });

  it("previews then commits ready_only with dry-run default and refreshes", async () => {
    const user = userEvent.setup();
    const { fetchImpl, mutateSpy } = fetchFor();
    await renderConsole(fetchImpl);

    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input") as HTMLInputElement;
    const file = new File(["---\ntitle: X\n---\n# X\n"], "us113-upload-article.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);
    await user.click(screen.getByTestId("article-upload-run-preview"));

    await waitFor(() => {
      expect(screen.getByTestId("article-upload-step-preview")).toBeInTheDocument();
    });
    expect(screen.getByText("us113-upload-article.md")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-planned-schedule")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-frontmatter-completion")).toHaveTextContent(
      /solo de consola/i,
    );
    expect(screen.getByTestId("article-upload-frontmatter-completion")).toHaveTextContent(
      /image/i,
    );

    await user.click(screen.getByTestId("article-upload-continue-mode"));
    expect(screen.getByTestId("article-upload-step-mode")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-mode-ready")).toBeChecked();
    expect(screen.getByTestId("article-upload-dry-run-toggle")).toBeChecked();

    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));

    await waitFor(() => {
      expect(screen.getByTestId("article-upload-step-result")).toBeInTheDocument();
    });
    expect(screen.getByTestId("article-upload-timeline")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-nav-article")).toBeInTheDocument();
    expect(screen.getByTestId("article-upload-nav-calendar")).toBeInTheDocument();

    expect(
      mutateSpy.mock.calls.some((c) => String(c[0].url).includes("/upload/preview")),
    ).toBe(true);
    expect(
      mutateSpy.mock.calls.some((c) => String(c[0].url).includes("/upload/commit")),
    ).toBe(true);
  });

  it("shows actionable error for duplicate rejection", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      preview: {
        status: "preview_failed",
        dry_run: true,
        ok: false,
        error_code: "duplicate_slug",
        error: "An article with this slug already exists (duplicate/collision).",
        errors: ["duplicate_slug"],
        campaign_id: "flow-a-2026-08-05-dup",
        publication_date: "2026-08-05",
        normalized_filename: "dup.md",
        title: "Duplicated Article",
        slug: "dup",
        public_slug: "dup",
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    const file = new File(["x"], "dup.md", { type: "text/markdown" });
    await user.upload(input, file);
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-preview-guidance")).toHaveTextContent(
        /Ya existe un artículo con este slug/i,
      );
    });
    expect(screen.queryByTestId("article-upload-error")).not.toBeInTheDocument();
    expect(screen.getByTestId("article-upload-open-existing")).toBeInTheDocument();
    expect(
      screen.getByTestId("article-upload-open-existing-calendar"),
    ).toBeInTheDocument();
  });

  it("explains commit timeout as a long-running Flow A operation", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      commit: { detail: "upstream timeout" },
      commitStatus: 504,
    });
    await renderConsole(fetchImpl);

    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input") as HTMLInputElement;
    const file = new File(["---\ntitle: X\n---\n# X\n"], "us113-upload-article.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-step-preview")).toBeInTheDocument();
    });
    await user.click(screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-mode-process"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));

    await waitFor(() => {
      expect(screen.getByTestId("article-upload-error")).toHaveTextContent(
        /tardó demasiado/i,
      );
    });
    expect(screen.getByTestId("article-upload-error")).toHaveTextContent(
      /revisa Artículos, Calendario o Centro de recuperación/i,
    );
  });

  it("names required frontmatter fields when Markdown validation fails", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      preview: {
        status: "preview_failed",
        dry_run: true,
        ok: false,
        error_code: "invalid_markdown_frontmatter",
        error: "The Markdown frontmatter is invalid or missing required fields.",
        errors: ["frontmatter_required_field_missing"],
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    const file = new File(["---\ntitle: X\n---\n# X\n"], "missing-frontmatter.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => {
      const error = screen.getByTestId("article-upload-preview-guidance");
      expect(error).toHaveTextContent(/layout: post/i);
      expect(error).toHaveTextContent(/date/i);
      expect(error).toHaveTextContent(/image/i);
    });
  });

  it("does not render object placeholders for structured upload errors", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      previewStatus: 422,
      preview: {
        detail: {
          errors: [
            {
              code: "frontmatter_required_field_missing",
              message:
                "Frontmatter is missing required fields: layout, date, categories, tags, description, image.",
            },
          ],
        },
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    const file = new File(["---\ntitle: X\n---\n# X\n"], "missing-frontmatter.md", {
      type: "text/markdown",
    });
    await user.upload(input, file);
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-error")).toHaveTextContent(
        /frontmatter del Markdown es inválido/i,
      );
    });
    expect(screen.getByTestId("article-upload-error")).not.toHaveTextContent(
      "[object Object]",
    );
  });

  it("routes process-now failure to Recovery Center affordance", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      commit: {
        status: "partial",
        dry_run: false,
        mode: "process_now",
        ok: false,
        campaign_id: "flow-a-2026-08-05-us113-upload-article",
        incomplete: true,
        error: "Process-now failed partway through Flow A.",
        next_safe_step: "Open Recovery Center",
        timeline: [{ step: "publish_blog", status: "failed" }],
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    await user.upload(
      input,
      new File(["ok"], "us113-upload-article.md", { type: "text/markdown" }),
    );
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-mode-process"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-nav-recovery")).toBeInTheDocument();
    });
  });

  it("keeps upload control keyboard reachable from Artículos header", async () => {
    const { fetchImpl } = fetchFor();
    await renderConsole(fetchImpl);
    const btn = screen.getByTestId("articulos-upload-markdown");
    btn.focus();
    expect(document.activeElement).toBe(btn);
    expect(within(screen.getByTestId("work-area-articulos")).getByTestId("articulos-upload-markdown")).toBeVisible();
  });

  it("shows ready-only next-scan copy when known", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      commit: {
        ...previewOk(),
        status: "committed",
        dry_run: false,
        mode: "ready_only",
        ok: true,
        ready_intake_status: "ready_for_next_run",
        expected_next_scan_known: true,
        expected_next_scan_at_utc: "2026-08-06T09:00:00Z",
        expected_next_scan_note: "Documented Flow A n8n ready-folder schedule",
        timeline: [{ step: "write_ready_intake", status: "completed" }],
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    await user.upload(
      input,
      new File(["ok"], "us113-upload-article.md", { type: "text/markdown" }),
    );
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-ready-scan")).toHaveTextContent(
        /2026-08-06T09:00:00Z/,
      );
    });
  });

  it("shows unknown next-scan copy without inventing a time", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      commit: {
        ...previewOk(),
        status: "committed",
        dry_run: false,
        mode: "ready_only",
        ok: true,
        ready_intake_status: "ready_for_next_run",
        expected_next_scan_known: false,
        expected_next_scan_at_utc: null,
        timeline: [{ step: "write_ready_intake", status: "completed" }],
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    await user.upload(
      input,
      new File(["ok"], "us113-upload-article.md", { type: "text/markdown" }),
    );
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));
    await waitFor(() => {
      const copy = screen.getByTestId("article-upload-ready-scan");
      expect(copy).toHaveTextContent(/no está disponible/i);
      expect(copy).not.toHaveTextContent(/\d{2}:\d{2}/);
    });
  });

  it("offers LinkedIn publications navigation after process-now", async () => {
    const user = userEvent.setup();
    const { fetchImpl } = fetchFor({
      commit: {
        ...previewOk(),
        status: "committed",
        dry_run: false,
        mode: "process_now",
        ok: true,
        timeline: [
          { step: "publish_blog", status: "completed" },
          { step: "schedule_linkedin", status: "completed" },
        ],
      },
    });
    await renderConsole(fetchImpl);
    await user.click(screen.getByTestId("articulos-upload-markdown"));
    const input = screen.getByTestId("article-upload-file-input");
    await user.upload(
      input,
      new File(["ok"], "us113-upload-article.md", { type: "text/markdown" }),
    );
    await user.click(screen.getByTestId("article-upload-run-preview"));
    await waitFor(() => screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-continue-mode"));
    await user.click(screen.getByTestId("article-upload-mode-process"));
    await user.click(screen.getByTestId("article-upload-dry-run-toggle"));
    await user.click(screen.getByTestId("article-upload-confirm-commit"));
    await waitFor(() => {
      expect(screen.getByTestId("article-upload-nav-linkedin")).toBeInTheDocument();
      expect(screen.getByTestId("article-upload-linkedin-honesty")).toHaveTextContent(
        /programado.*≠.*en vivo/i,
      );
    });
    await user.click(screen.getByTestId("article-upload-nav-linkedin"));
    await waitFor(() => {
      expect(screen.getByTestId("nav-calendario")).toHaveAttribute(
        "aria-current",
        "page",
      );
    });
  });
});
