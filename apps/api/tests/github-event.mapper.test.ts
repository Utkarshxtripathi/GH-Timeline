import { describe, expect, it } from "vitest";

import {
  mapCommitToNormalizedEvent,
  mapIssueToNormalizedEvent,
  mapPullRequestToNormalizedEvent,
  mapReleaseToNormalizedEvent,
} from "../src/github/github-event.mapper";
import type {
  GitHubCommitResponse,
  GitHubIssueResponse,
  GitHubPullRequestResponse,
  GitHubReleaseResponse,
} from "../src/github/github.types";

describe("github event mappers", () => {
  it("maps commits into normalized commit events", () => {
    const commit: GitHubCommitResponse = {
      sha: "abc123",
      html_url: "https://github.com/openai/openai-node/commit/abc123",
      commit: {
        message: "feat: add timeline parser",
        author: {
          name: "octocat",
          date: "2026-01-01T10:00:00.000Z",
        },
        committer: {
          name: "octocat",
          date: "2026-01-01T10:00:00.000Z",
        },
      },
      author: {
        login: "octocat",
      },
    };

    const mapped = mapCommitToNormalizedEvent("openai/openai-node", commit);

    expect(mapped).toMatchObject({
      githubEventId: "abc123",
      eventType: "COMMIT",
      payload: {
        repositoryFullName: "openai/openai-node",
        sha: "abc123",
        message: "feat: add timeline parser",
        author: "octocat",
      },
    });
    expect(mapped.occurredAt.toISOString()).toBe("2026-01-01T10:00:00.000Z");
  });

  it("maps pull requests into normalized pull-request events", () => {
    const pullRequest: GitHubPullRequestResponse = {
      id: 42,
      number: 12,
      state: "open",
      title: "Improve digest formatting",
      html_url: "https://github.com/openai/openai-node/pull/12",
      created_at: "2026-02-02T10:00:00.000Z",
      updated_at: "2026-02-03T10:00:00.000Z",
      user: {
        login: "maintainer",
      },
    };

    const mapped = mapPullRequestToNormalizedEvent("openai/openai-node", pullRequest);

    expect(mapped).toMatchObject({
      githubEventId: "42",
      eventType: "PULL_REQUEST",
      payload: {
        pullRequestNumber: 12,
        title: "Improve digest formatting",
        state: "open",
        author: "maintainer",
      },
    });
    expect(mapped.occurredAt.toISOString()).toBe("2026-02-03T10:00:00.000Z");
  });

  it("maps issues into normalized issue events", () => {
    const issue: GitHubIssueResponse = {
      id: 7,
      number: 77,
      state: "closed",
      title: "Webhook retries fail",
      html_url: "https://github.com/openai/openai-node/issues/77",
      created_at: "2026-03-01T12:00:00.000Z",
      updated_at: "2026-03-05T15:00:00.000Z",
      user: {
        login: "triager",
      },
    };

    const mapped = mapIssueToNormalizedEvent("openai/openai-node", issue);

    expect(mapped).toMatchObject({
      githubEventId: "7",
      eventType: "ISSUE",
      payload: {
        issueNumber: 77,
        title: "Webhook retries fail",
        state: "closed",
        author: "triager",
      },
    });
    expect(mapped.occurredAt.toISOString()).toBe("2026-03-05T15:00:00.000Z");
  });

  it("maps releases into normalized release events", () => {
    const release: GitHubReleaseResponse = {
      id: 99,
      tag_name: "v1.0.0",
      name: "First stable release",
      html_url: "https://github.com/openai/openai-node/releases/tag/v1.0.0",
      published_at: "2026-04-01T08:30:00.000Z",
      created_at: "2026-03-31T08:30:00.000Z",
      author: {
        login: "release-bot",
      },
    };

    const mapped = mapReleaseToNormalizedEvent("openai/openai-node", release);

    expect(mapped).toMatchObject({
      githubEventId: "99",
      eventType: "RELEASE",
      payload: {
        tagName: "v1.0.0",
        name: "First stable release",
        author: "release-bot",
      },
    });
    expect(mapped.occurredAt.toISOString()).toBe("2026-04-01T08:30:00.000Z");
  });
});
