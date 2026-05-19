import { describe, expect, it } from "vitest";

import { GitHubRateLimitError } from "../src/github/github-rate-limit.error";

describe("GitHubRateLimitError", () => {
  it("exposes retry-after details for user-friendly handling", () => {
    const error = new GitHubRateLimitError("Rate limited", 120);
    expect(error.retryAfterSeconds).toBe(120);
    expect(error.message).toContain("Rate limited");
  });
});
