/**
 * Confirmation for real (non-dry-run) mutations.
 * Matches Stories 1–3: dry-run default on; real writes require confirm.
 */
export function confirmRealMutation(actionLabel: string): boolean {
  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return false;
  }
  return window.confirm(
    `Make a real ${actionLabel} (not preview)? This will save campaign metadata. It does not publish live to LinkedIn.`,
  );
}

/** US-109 — stronger confirmation for irreversible recovery cancel. */
export function confirmRecoveryCancel(campaignId: string): boolean {
  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return false;
  }
  return window.confirm(
    `Cancel recovery eligibility for ${campaignId}? ` +
      `This is irreversible from the console (no uncancel). ` +
      `It does not move files or invent stage success, but resume/repair stay blocked.`,
  );
}

export function newIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `console-${Date.now()}-${Math.random().toString().slice(2, 10)}`;
}
