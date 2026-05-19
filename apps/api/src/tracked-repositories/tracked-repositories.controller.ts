import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import {
  addTrackedRepositorySchema,
  removeTrackedRepositorySchema,
  updateTrackedEventFiltersSchema,
} from "@gh-timeline/shared";

import { ClerkAuthGuard } from "../auth/clerk-auth.guard";
import { TrackedRepositoriesService } from "./tracked-repositories.service";

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
  };
}

@Controller("tracked-repositories")
@UseGuards(ClerkAuthGuard)
export class TrackedRepositoriesController {
  constructor(
    @Inject(TrackedRepositoriesService)
    private readonly trackedRepositoriesService: TrackedRepositoriesService,
  ) {}

  @Post()
  async addTrackedRepository(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const parsedBody = addTrackedRepositorySchema.safeParse(body);

    if (!parsedBody.success) {
      throw new BadRequestException(parsedBody.error.issues[0]?.message ?? "Invalid request payload.");
    }

    return this.trackedRepositoriesService.addTrackedRepository(req.user.sub, parsedBody.data);
  }

  @Get()
  async listTrackedRepositories(@Req() req: AuthenticatedRequest) {
    return this.trackedRepositoriesService.listTrackedRepositories(req.user.sub);
  }

  @Put("filters")
  async updateTrackedRepositoryFilters(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const parsedBody = updateTrackedEventFiltersSchema.safeParse(body);

    if (!parsedBody.success) {
      throw new BadRequestException(parsedBody.error.issues[0]?.message ?? "Invalid request payload.");
    }

    return this.trackedRepositoriesService.updateTrackedRepositoryFilters(req.user.sub, parsedBody.data);
  }

  @Delete()
  async removeTrackedRepository(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const parsedBody = removeTrackedRepositorySchema.safeParse(body);

    if (!parsedBody.success) {
      throw new BadRequestException(parsedBody.error.issues[0]?.message ?? "Invalid request payload.");
    }

    return this.trackedRepositoriesService.removeTrackedRepository(
      req.user.sub,
      parsedBody.data.trackedRepositoryId,
    );
  }
}
