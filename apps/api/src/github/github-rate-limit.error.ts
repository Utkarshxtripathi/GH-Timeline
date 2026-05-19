export class GitHubRateLimitError extends Error {
  constructor(
    message = "GitHub API rate limit exceeded. Please try again later.",
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "GitHubRateLimitError";
  }
}
