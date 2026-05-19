import type {
  GitHubCommitResponse,
  GitHubIssueResponse,
  GitHubPullRequestResponse,
  GitHubReleaseResponse,
  NormalizedCommitEvent,
  NormalizedIssueEvent,
  NormalizedPullRequestEvent,
  NormalizedReleaseEvent,
} from "./github.types";

function parseOccurredAt(timestamp: string | null | undefined): Date {
  if (!timestamp) {
    return new Date();
  }

  return new Date(timestamp);
}

export function mapCommitToNormalizedEvent(
  repositoryFullName: string,
  commit: GitHubCommitResponse,
): NormalizedCommitEvent {
  return {
    githubEventId: commit.sha,
    eventType: "COMMIT",
    occurredAt: parseOccurredAt(commit.commit.author.date ?? commit.commit.committer.date),
    payload: {
      repositoryFullName,
      sha: commit.sha,
      message: commit.commit.message,
      url: commit.html_url,
      author: commit.author?.login ?? commit.commit.author.name,
    },
  };
}

export function mapPullRequestToNormalizedEvent(
  repositoryFullName: string,
  pullRequest: GitHubPullRequestResponse,
): NormalizedPullRequestEvent {
  return {
    githubEventId: String(pullRequest.id),
    eventType: "PULL_REQUEST",
    occurredAt: parseOccurredAt(pullRequest.updated_at ?? pullRequest.created_at),
    payload: {
      repositoryFullName,
      pullRequestNumber: pullRequest.number,
      title: pullRequest.title,
      state: pullRequest.state,
      url: pullRequest.html_url,
      author: pullRequest.user.login,
    },
  };
}

export function mapIssueToNormalizedEvent(
  repositoryFullName: string,
  issue: GitHubIssueResponse,
): NormalizedIssueEvent {
  return {
    githubEventId: String(issue.id),
    eventType: "ISSUE",
    occurredAt: parseOccurredAt(issue.updated_at ?? issue.created_at),
    payload: {
      repositoryFullName,
      issueNumber: issue.number,
      title: issue.title,
      state: issue.state,
      url: issue.html_url,
      author: issue.user.login,
    },
  };
}

export function mapReleaseToNormalizedEvent(
  repositoryFullName: string,
  release: GitHubReleaseResponse,
): NormalizedReleaseEvent {
  return {
    githubEventId: String(release.id),
    eventType: "RELEASE",
    occurredAt: parseOccurredAt(release.published_at ?? release.created_at),
    payload: {
      repositoryFullName,
      tagName: release.tag_name,
      name: release.name,
      url: release.html_url,
      author: release.author.login,
    },
  };
}
