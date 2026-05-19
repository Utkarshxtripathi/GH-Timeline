import { z } from "zod";

const gitHubNamePattern = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const repositoryNamePattern = /^[A-Za-z0-9._-]+$/;

export const emailSchema = z.string().trim().toLowerCase().email();

export const gitHubUsernameSchema = z
  .string()
  .trim()
  .min(1)
  .max(39)
  .regex(gitHubNamePattern, "Invalid GitHub username.");

export const repositoryOwnerSchema = gitHubUsernameSchema;

export const repositoryNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(repositoryNamePattern, "Invalid GitHub repository name.");

export const repositoryUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((url) => {
    const parsed = new URL(url);

    return parsed.hostname === "github.com" && parsed.pathname.split("/").filter(Boolean).length >= 2;
  }, "Expected a GitHub repository URL.");
