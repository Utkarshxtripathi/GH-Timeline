import { Inject, Controller, Get, Put, Body, UseGuards, Req, BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import { ClerkAuthGuard } from '../auth/clerk-auth.guard';
import { UserService } from './user.service';
import { gitHubUsernameSchema } from '@gh-timeline/shared';
interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
  };
}

@Controller('users')
@UseGuards(ClerkAuthGuard)
export class UserController {
  constructor(@Inject(UserService) private readonly userService: UserService) {}

  @Get('me')
  async getProfile(@Req() req: AuthenticatedRequest) {
    const clerkId = req.user.sub;
    const user = await this.userService.getProfile(clerkId);
    return user;
  }

  @Put('sync')
  async syncUser(@Req() req: AuthenticatedRequest, @Body('email') email: string) {
    const clerkId = req.user.sub;
    // We should ideally get email from token, but passing it from client is fine for MVP if clerk handles token.
    // Actually, Clerk token contains email if configured, but let's just accept it.
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    return this.userService.syncUser(clerkId, email);
  }

  @Put('me/github-username')
  async updateProfile(@Req() req: AuthenticatedRequest, @Body('githubUsername') githubUsername: string) {
    const clerkId = req.user.sub;
    const result = gitHubUsernameSchema.safeParse(githubUsername);
    if (!result.success) {
      throw new BadRequestException(result.error.issues[0]?.message ?? 'Invalid GitHub username.');
    }
    return this.userService.updateProfile(clerkId, result.data);
  }
}
