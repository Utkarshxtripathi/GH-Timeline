export interface ParsedRepositoryIdentifier {
  owner: string;
  repositoryName: string;
  fullName: string;
}

export interface GitHubUserResponse {
  id: number;
  login: string;
}

export interface GitHubRepositoryResponse {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  private: boolean;
  owner: {
    login: string;
  };
}

export interface GitHubRepositoryEventResponse {
  id: string;
  type: string;
  created_at: string;
  payload: Record<string, unknown>;
}

export interface GitHubCommitResponse {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string | null;
    };
    committer: {
      name: string;
      date: string | null;
    };
  };
  author: {
    login: string;
  } | null;
}

export interface GitHubPullRequestResponse {
  id: number;
  number: number;
  state: string;
  title: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  user: {
    login: string;
  };
}

export interface GitHubIssueResponse {
  id: number;
  number: number;
  state: string;
  title: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  user: {
    login: string;
  };
  pull_request?: Record<string, unknown>;
}

export interface GitHubReleaseResponse {
  id: number;
  tag_name: string;
  name: string | null;
  html_url: string;
  published_at: string | null;
  created_at: string;
  author: {
    login: string;
  };
}

type NormalizedGitHubEventType = "COMMIT" | "PULL_REQUEST" | "ISSUE" | "RELEASE";

interface NormalizedGitHubEventBase<TPayload extends Record<string, unknown>> {
  githubEventId: string;
  eventType: NormalizedGitHubEventType;
  occurredAt: Date;
  payload: TPayload;
}

export type NormalizedCommitEvent = NormalizedGitHubEventBase<{
  repositoryFullName: string;
  sha: string;
  message: string;
  url: string;
  author: string;
}>;

export type NormalizedPullRequestEvent = NormalizedGitHubEventBase<{
  repositoryFullName: string;
  pullRequestNumber: number;
  title: string;
  state: string;
  url: string;
  author: string;
}>;

export type NormalizedIssueEvent = NormalizedGitHubEventBase<{
  repositoryFullName: string;
  issueNumber: number;
  title: string;
  state: string;
  url: string;
  author: string;
}>;

export type NormalizedReleaseEvent = NormalizedGitHubEventBase<{
  repositoryFullName: string;
  tagName: string;
  name: string | null;
  url: string;
  author: string;
}>;

export type NormalizedGitHubEvent =
  | NormalizedCommitEvent
  | NormalizedPullRequestEvent
  | NormalizedIssueEvent
  | NormalizedReleaseEvent;
