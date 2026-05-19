import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";
import { GitHubModule } from "../github/github.module";
import { SecurityModule } from "../security/security.module";
import { TrackedRepositoriesController } from "./tracked-repositories.controller";
import { TrackedRepositoriesService } from "./tracked-repositories.service";

@Module({
  imports: [DatabaseModule, GitHubModule, SecurityModule],
  controllers: [TrackedRepositoriesController],
  providers: [TrackedRepositoriesService],
  exports: [TrackedRepositoriesService],
})
export class TrackedRepositoriesModule {}
