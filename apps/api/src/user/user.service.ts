import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class UserService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  async syncUser(clerkId: string, email: string) {
    return this.db.user.upsert({
      where: { clerkId },
      update: { email },
      create: { clerkId, email },
    });
  }

  async getProfile(clerkId: string) {
    return this.db.user.findUnique({
      where: { clerkId },
    });
  }

  async updateProfile(clerkId: string, githubUsername: string) {
    return this.db.user.update({
      where: { clerkId },
      data: { githubUsername },
    });
  }
}
