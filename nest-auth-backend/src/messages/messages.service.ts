import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, and, desc, lt, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';

type DbType = NodePgDatabase<typeof schema>;

@Injectable()
export class MessagesService {
  constructor(@Inject(DB) private readonly db: DbType) {}

  async send(
    channelId: string,
    authorId: string,
    content: string,
    replyToId?: string,
    attachments?: Array<{ url: string; filename: string; mimeType: string; size: number }>,
    mentionedUserIds?: string[],
  ) {
    const type = content ? 'text' : 'file';

    const [msg] = await this.db
      .insert(schema.message)
      .values({ channelId, authorId, content, type, replyToId })
      .returning();

    if (attachments?.length) {
      await this.db.insert(schema.messageAttachment).values(
        attachments.map((a) => ({
          messageId: msg.id,
          url: a.url,
          filename: a.filename,
          mimeType: a.mimeType,
          size: a.size,
        })),
      );
    }

    if (mentionedUserIds?.length) {
      await this.db.insert(schema.messageMention).values(
        mentionedUserIds.map((uid) => ({
          messageId: msg.id,
          mentionedUserId: uid,
        })),
      );
    }

    return msg;
  }

  async getChannelMessages(
    channelId: string,
    limit = 50,
    beforeId?: string,
  ) {
    let query = this.db
      .select()
      .from(schema.message)
      .where(
        beforeId
          ? and(
              eq(schema.message.channelId, channelId),
              lt(schema.message.id, beforeId),
            )
          : eq(schema.message.channelId, channelId),
      )
      .orderBy(desc(schema.message.createdAt))
      .limit(limit);

    const rows = await query;
    return rows.reverse(); // Return oldest first
  }

  async edit(messageId: string, userId: string, content: string) {
    const [msg] = await this.db
      .select()
      .from(schema.message)
      .where(eq(schema.message.id, messageId))
      .limit(1);

    if (!msg) throw new NotFoundException('Message not found');
    if (msg.authorId !== userId) throw new ForbiddenException('Cannot edit others messages');

    const [updated] = await this.db
      .update(schema.message)
      .set({ content, editedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.message.id, messageId))
      .returning();

    return updated;
  }

  async delete(messageId: string, userId: string, isAdmin = false) {
    const [msg] = await this.db
      .select()
      .from(schema.message)
      .where(eq(schema.message.id, messageId))
      .limit(1);

    if (!msg) throw new NotFoundException('Message not found');
    if (!isAdmin && msg.authorId !== userId) {
      throw new ForbiddenException('Cannot delete others messages');
    }

    await this.db
      .update(schema.message)
      .set({ deletedAt: new Date(), content: '', updatedAt: new Date() })
      .where(eq(schema.message.id, messageId));
  }

  async addReaction(messageId: string, userId: string, emoji: string) {
    const existing = await this.db
      .select()
      .from(schema.messageReaction)
      .where(
        and(
          eq(schema.messageReaction.messageId, messageId),
          eq(schema.messageReaction.userId, userId),
          eq(schema.messageReaction.emoji, emoji),
        ),
      )
      .limit(1);

    if (existing[0]) {
      // Toggle off
      await this.db
        .delete(schema.messageReaction)
        .where(eq(schema.messageReaction.id, existing[0].id));
      return { removed: true };
    }

    const [reaction] = await this.db
      .insert(schema.messageReaction)
      .values({ messageId, userId, emoji })
      .returning();

    return reaction;
  }

  async getReactions(messageId: string) {
    return this.db
      .select()
      .from(schema.messageReaction)
      .where(eq(schema.messageReaction.messageId, messageId));
  }

  async pin(messageId: string, userId: string) {
    const [updated] = await this.db
      .update(schema.message)
      .set({ isPinned: true })
      .where(eq(schema.message.id, messageId))
      .returning();
    return updated;
  }
}
