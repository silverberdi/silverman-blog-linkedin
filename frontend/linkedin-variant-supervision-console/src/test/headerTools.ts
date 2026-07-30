/**
 * US-101 — open Tools overflow before secondary header actions.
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
  await openHeaderTools(user);
  await user.click(await screen.findByTestId(testId));
}
