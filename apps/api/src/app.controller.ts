import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { ServiceHealth } from "@gh-timeline/shared";

@Controller()
@SkipThrottle()
export class AppController {
  @Get("health")
  health(): ServiceHealth {
    return {
      status: "ok",
      service: "gh-timeline-api",
    };
  }
}
