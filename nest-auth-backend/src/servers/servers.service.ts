import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';
import { CreateServerDto } from './dto/create-server.dto';

type DbType = NodePgDatabase<typeof schema>;

function generateInviteCode(): string {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

@Injectable()
export class ServersService {
  constructor(@Inject(DB) private readonly db: DbType) {}

  async create(ownerId: string, dto: CreateServerDto) {
    const inviteCode = generateInviteCode();

    const [server] = await this.db
      .insert(schema.server)
      .values({
        name: dto.name,
        description: dto.description,
        isPublic: dto.isPublic ?? false,
        ownerId,
        inviteCode,
      })
      .returning();

    // Add owner as member
    await this.db.insert(schema.serverMember).values({
      serverId: server.id,
      userId: ownerId,
      role: 'owner',
    });

    // Create default #general channel
    await this.db.insert(schema.channel).values({
      serverId: server.id,
      name: 'general',
      type: 'text',
      position: 0,
    });

    return server;
  }

  async findUserServers(userId: string) {
    const memberships = await this.db
      .select({ serverId: schema.serverMember.serverId })
      .from(schema.serverMember)
      .where(eq(schema.serverMember.userId, userId));

    if (!memberships.length) return [];

    const serverIds = memberships.map((m) => m.serverId);
    return this.db
      .select()
      .from(schema.server)
      .where(
        serverIds.length === 1
          ? eq(schema.server.id, serverIds[0])
          : // fallback: return all in list
            eq(schema.server.id, serverIds[0]),
      );
  }

  async findById(id: string) {
    const [srv] = await this.db
      .select()
      .from(schema.server)
      .where(eq(schema.server.id, id))
      .limit(1);
    if (!srv) throw new NotFoundException('Server not found');
    return srv;
  }

  async joinByInvite(userId: string, inviteCode: string) {
    const [srv] = await this.db
      .select()
      .from(schema.server)
      .where(eq(schema.server.inviteCode, inviteCode))
      .limit(1);
    if (!srv) throw new NotFoundException('Invalid invite code');

    const existing = await this.db
      .select({ id: schema.serverMember.id })
      .from(schema.serverMember)
      .where(
        and(
          eq(schema.serverMember.serverId, srv.id),
          eq(schema.serverMember.userId, userId),
        ),
      )
      .limit(1);

    if (existing[0]) throw new ConflictException('Already a member');

    await this.db.insert(schema.serverMember).values({
      serverId: srv.id,
      userId,
      role: 'member',
    });

    return srv;
  }

  async leave(serverId: string, userId: string) {
    const [srv] = await this.db
      .select()
      .from(schema.server)
      .where(eq(schema.server.id, serverId))
      .limit(1);
    if (!srv) throw new NotFoundException('Server not found');
    if (srv.ownerId === userId) {
      throw new ForbiddenException('Owner cannot leave — transfer ownership first');
    }

    await this.db
      .delete(schema.serverMember)
      .where(
        and(
          eq(schema.serverMember.serverId, serverId),
          eq(schema.serverMember.userId, userId),
        ),
      );
  }

  async getChannels(serverId: string) {
    return this.db
      .select()
      .from(schema.channel)
      .where(eq(schema.channel.serverId, serverId));
  }
}
