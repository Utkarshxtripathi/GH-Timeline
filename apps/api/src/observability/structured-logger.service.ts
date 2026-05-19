import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class StructuredLoggerService {
  private readonly logger = new Logger("GH-Timeline");

  logGitHubRequest(details: Record<string, unknown>) {
    this.logger.log(JSON.stringify({ scope: "github", ...details }));
  }

  logEmailSend(details: Record<string, unknown>) {
    this.logger.log(JSON.stringify({ scope: "email", ...details }));
  }

  logScheduledJob(details: Record<string, unknown>) {
    this.logger.log(JSON.stringify({ scope: "scheduled-job", ...details }));
  }
}
