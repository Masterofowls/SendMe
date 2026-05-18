import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';
import { UpdateProfileDto } from './dto/update-profile.dto';

type DbType = NodePgDatabase<typeof schema>;

@Injectable()
export class ProfileService {
  constructor(@Inject(DB) private readonly db: DbType) {}

  async getOrCreate(userId: string) {
    const rows = await this.db
      .select()
      .from(schema.userProfile)
      .where(eq(schema.userProfile.userId, userId))
      .limit(1);

    if (rows.length > 0) return rows[0];

    const [created] = await this.db
      .insert(schema.userProfile)
      .values({ userId })
      .returning();
    return created;
  }

  async getByUserId(userId: string) {
    const rows = await this.db
      .select()
      .from(schema.userProfile)
      .where(eq(schema.userProfile.userId, userId))
      .limit(1);
    if (!rows[0]) throw new NotFoundException('Profile not found');
    return rows[0];
  }

  async getByUsername(username: string) {
    const rows = await this.db
      .select()
      .from(schema.userProfile)
      .where(eq(schema.userProfile.username, username))
      .limit(1);
    if (!rows[0]) throw new NotFoundException('User not found');
    return rows[0];
  }

  async update(userId: string, dto: UpdateProfileDto) {
    if (dto.username) {
      const existing = await this.db
        .select({ id: schema.userProfile.id })
        .from(schema.userProfile)
        .where(eq(schema.userProfile.username, dto.username))
        .limit(1);
      if (existing[0] && existing[0].id !== userId) {
        throw new ConflictException('Username already taken');
      }
    }

    const [updated] = await this.db
      .update(schema.userProfile)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(schema.userProfile.userId, userId))
      .returning();

    if (!updated) {
      // Profile doesn't exist yet — create it
      const [created] = await this.db
        .insert(schema.userProfile)
        .values({ userId, ...dto })
        .returning();
      return created;
    }
    return updated;
  }

  async updateAvatar(userId: string, avatarUrl: string) {
    const [updated] = await this.db
      .update(schema.userProfile)
      .set({ avatarUrl, updatedAt: new Date() })
      .where(eq(schema.userProfile.userId, userId))
      .returning();
    return updated;
  }
}
