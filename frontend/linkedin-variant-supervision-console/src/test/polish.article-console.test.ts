import { describe, expect, it } from "vitest";
import { ARTICLE_ORIGIN_LABEL, buildArticleRecords } from "../models/articleAdministration";
import type { ScheduleItem } from "../models/supervision";

describe("article console polish", () => {
  it("uses operator-facing Human/IA origin labels", () => {
    expect(ARTICLE_ORIGIN_LABEL.flow_a).toBe("Human");
    expect(ARTICLE_ORIGIN_LABEL.flow_b_origin).toBe("IA");
  });

  it("preserves a validated article as a list record without inventing schedule data", () => {
    const item = { campaignId: "2026-12-21-human-article", itemId: "blog-1", channel: "blog", title: "Nuevo artículo", publicationState: "planned", scheduledAtUtc: null } as unknown as ScheduleItem;
    const [record] = buildArticleRecords({ scheduleItems: [item] });
    expect(record.title).toBe("Nuevo artículo");
    expect(record.originLabel).toBe("Human");
    expect(record.nextScheduledAtUtc).toBeNull();
  });
});
