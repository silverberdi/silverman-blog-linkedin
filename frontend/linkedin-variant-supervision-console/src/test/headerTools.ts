/**
 * US-101 / US-106 — secondary header entry helpers.
 * Gap settings stay in Tools; Drafts IA and Backlog use primary nav.
 */
import { screen } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

export type HeaderSecondaryTestId =
  | "header-gap-settings-btn"
  | "header-content-backlog-btn"
  | "header-flow-b-drafts-btn";

export async function openHeaderTools(user: UserEvent): Promise<void> {
  await user.click(await screen.findByTestId("header-tools-btn"));
}

export async function clickHeaderSecondary(
  user: UserEvent,
  testId: HeaderSecondaryTestId,
): Promise<void> {
  if (testId === "header-gap-settings-btn") {
    await openHeaderTools(user);
    await user.click(await screen.findByTestId(testId));
    return;
  }
  if (testId === "header-content-backlog-btn") {
    await user.click(await screen.findByTestId("nav-backlog"));
    // Keep legacy testid for callers that query the open control after nav.
    return;
  }
  if (testId === "header-flow-b-drafts-btn") {
    await user.click(await screen.findByTestId("nav-drafts-ia"));
    return;
  }
}
