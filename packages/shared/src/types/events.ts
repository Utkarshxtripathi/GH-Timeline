export const repositoryEventTypes = ["commits", "pull_requests", "issues", "releases"] as const;

export type RepositoryEventType = (typeof repositoryEventTypes)[number];
