import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';

type DbType = NodePgDatabase<typeof schema>;

@Injectable()
export class ChannelsService {
  constructor(@Inject(DB) private readonly db: DbType) {}

  async create(
    serverId: string,
    userId: string,
    name: string,
    type: 'text' | 'voice' | 'announcement' = 'text',
    topic?: string,
  ) {
    // Check user is admin/owner
    await this.requireAdminRole(serverId, userId);

    const existing = await this.db
      .select({ position: schema.channel.position })
      .from(schema.channel)
      .where(eq(schema.channel.serverId, serverId));

    const position = existing.length;

    const [channel] = await this.db
      .insert(schema.channel)
      .values({ serverId, name, type, topic, position })
      .returning();

    return channel;
  }

  async findByServer(serverId: string) {
    return this.db
      .select()
      .from(schema.channel)
      .where(eq(schema.channel.serverId, serverId));
  }

  async findById(id: string) {
    const [ch] = await this.db
      .select()
      .from(schema.channel)
      .where(eq(schema.channel.id, id))
      .limit(1);
    if (!ch) throw new NotFoundException('Channel not found');
    return ch;
  }

  async delete(channelId: string, userId: string) {
    const ch = await this.findById(channelId);
    await this.requireAdminRole(ch.serverId, userId);
    await this.db.delete(schema.channel).where(eq(schema.channel.id, channelId));
  }

  private async requireAdminRole(serverId: string, userId: string) {
    const [member] = await this.db
      .select({ role: schema.serverMember.role })
      .from(schema.serverMember)
      .where(
        and(
          eq(schema.serverMember.serverId, serverId),
          eq(schema.serverMember.userId, userId),
        ),
      )
      .limit(1);

    if (!member || !['owner', 'admin'].includes(member.role)) {
      throw new ForbiddenException('Admin or owner role required');
    }
  }
}
