import { Module } from "@nestjs/common";

import { ObservabilityModule } from "../observability/observability.module";
import { GitHubApiService } from "./github-api.service";

@Module({
  imports: [ObservabilityModule],
  providers: [GitHubApiService],
  exports: [GitHubApiService],
})
export class GitHubModule {}
