import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger("AuditLog");

  logRepositoryAction(action: "add" | "update" | "remove", details: Record<string, unknown>) {
    this.logger.log(
      JSON.stringify({
        scope: "repository-tracking",
        action,
        ...details,
      }),
    );
  }
}
