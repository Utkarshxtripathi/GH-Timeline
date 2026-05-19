import { describe, expect, it } from "vitest";

import {
  emailSchema,
  gitHubUsernameSchema,
  repositoryNameSchema,
  repositoryOwnerSchema,
  repositoryUrlSchema,
} from "./common";

describe("shared common schemas", () => {
  it("normalizes valid email addresses", () => {
    expect(emailSchema.parse(" Test@Example.com ")).toBe("test@example.com");
  });

  it("validates GitHub usernames and repository owners", () => {
    expect(gitHubUsernameSchema.safeParse("openai").success).toBe(true);
    expect(repositoryOwnerSchema.safeParse("openai-labs").success).toBe(true);
    expect(gitHubUsernameSchema.safeParse("-openai").success).toBe(false);
    expect(gitHubUsernameSchema.safeParse("openai-").success).toBe(false);
  });

  it("validates repository names", () => {
    expect(repositoryNameSchema.safeParse("openai-node").success).toBe(true);
    expect(repositoryNameSchema.safeParse("openai.node_1").success).toBe(true);
    expect(repositoryNameSchema.safeParse("openai node").success).toBe(false);
  });

  it("accepts GitHub repository URLs only", () => {
    expect(repositoryUrlSchema.safeParse("https://github.com/openai/openai-node").success).toBe(
      true,
    );
    expect(repositoryUrlSchema.safeParse("https://gitlab.com/openai/openai-node").success).toBe(
      false,
    );
    expect(repositoryUrlSchema.safeParse("https://github.com/openai").success).toBe(false);
  });
});
