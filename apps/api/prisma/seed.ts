import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import {
  PrismaClient,
  RepositoryVisibility,
  UserStatus,
} from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed script.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const user = await prisma.user.upsert({
    where: { clerkId: "clerk_test_user_1" },
    update: {
      email: "test@example.com",
      githubUsername: "octocat",
      status: UserStatus.ACTIVE,
    },
    create: {
      clerkId: "clerk_test_user_1",
      email: "test@example.com",
      githubUsername: "octocat",
      status: UserStatus.ACTIVE,
    },
  });

  const repository = await prisma.repository.upsert({
    where: { fullName: "octocat/Hello-World" },
    update: {
      isActive: true,
      owner: "octocat",
      name: "Hello-World",
      url: "https://github.com/octocat/Hello-World",
      visibility: RepositoryVisibility.PUBLIC,
    },
    create: {
      owner: "octocat",
      name: "Hello-World",
      fullName: "octocat/Hello-World",
      url: "https://github.com/octocat/Hello-World",
      visibility: RepositoryVisibility.PUBLIC,
      isActive: true,
    },
  });

  const existingTrackedRepository = await prisma.trackedRepository.findFirst({
    where: {
      repositoryId: repository.id,
      userId: user.id,
    },
  });

  if (existingTrackedRepository) {
    await prisma.trackedRepository.update({
      where: { id: existingTrackedRepository.id },
      data: {
        includeCommits: true,
        includeIssues: true,
        includePullRequests: true,
        includeReleases: true,
      },
    });
  } else {
    await prisma.trackedRepository.create({
      data: {
        repositoryId: repository.id,
        userId: user.id,
        includeCommits: true,
        includeIssues: true,
        includePullRequests: true,
        includeReleases: true,
      },
    });
  }

  console.log("Seeded test user, repository, and tracked repository.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
