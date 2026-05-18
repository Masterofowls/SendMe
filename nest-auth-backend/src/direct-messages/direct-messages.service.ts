import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { eq, desc, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB } from '../db/db.module';
import * as schema from '../db/schema';

type DbType = NodePgDatabase<typeof schema>;

@Injectable()
export class DirectMessagesService {
  constructor(@Inject(DB) private readonly db: DbType) {}

  async getOrCreateConversation(userAId: string, userBId: string) {
    const sorted = [userAId, userBId].sort();

    const all = await this.db.select().from(schema.conversation);
    const existing = all.find(
      (c) =>
        c.participantIds.includes(sorted[0]) &&
        c.participantIds.includes(sorted[1]) &&
        c.participantIds.length === 2,
    );

    if (existing) return existing;

    const [conv] = await this.db
      .insert(schema.conversation)
      .values({ participantIds: sorted })
      .returning();

    return conv;
  }

  async getConversations(userId: string) {
    const all = await this.db.select().from(schema.conversation);
    return all
      .filter((c) => c.participantIds.includes(userId))
      .sort((a, b) => {
        const aTime = a.updatedAt?.getTime() ?? 0;
        const bTime = b.updatedAt?.getTime() ?? 0;
        return bTime - aTime;
      });
  }

  private async getConversation(conversationId: string) {
    const [conv] = await this.db
      .select()
      .from(schema.conversation)
      .where(eq(schema.conversation.id, conversationId))
      .limit(1);
    if (!conv) throw new NotFoundException('Conversation not found');
    return conv;
  }

  private assertParticipant(conv: typeof schema.conversation.$inferSelect, userId: string) {
    if (!conv.participantIds.includes(userId)) {
      throw new ForbiddenException('Not a participant');
    }
  }

  async getMessages(conversationId: string, userId: string, limit = 50) {
    const conv = await this.getConversation(conversationId);
    this.assertParticipant(conv, userId);

    const messages = await this.db
      .select()
      .from(schema.directMessage)
      .where(eq(schema.directMessage.conversationId, conversationId))
      .orderBy(desc(schema.directMessage.createdAt))
      .limit(limit);

    return messages.reverse();
  }

  async send(
    conversationId: string,
    senderId: string,
    content: string,
    replyToId?: string,
  ) {
    const conv = await this.getConversation(conversationId);
    this.assertParticipant(conv, senderId);

    const [dm] = await this.db
      .insert(schema.directMessage)
      .values({ conversationId, authorId: senderId, content, replyToId })
      .returning();

    await this.db
      .update(schema.conversation)
      .set({ updatedAt: new Date(), lastMessageAt: new Date() })
      .where(eq(schema.conversation.id, conversationId));

    return dm;
  }

  async edit(dmId: string, userId: string, content: string) {
    const [dm] = await this.db
      .select()
      .from(schema.directMessage)
      .where(eq(schema.directMessage.id, dmId))
      .limit(1);

    if (!dm) throw new NotFoundException('Message not found');
    if (dm.authorId !== userId) throw new ForbiddenException('Cannot edit others messages');

    const [updated] = await this.db
      .update(schema.directMessage)
      .set({ content, editedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.directMessage.id, dmId))
      .returning();

    return updated;
  }

  async delete(dmId: string, userId: string) {
    const [dm] = await this.db
      .select()
      .from(schema.directMessage)
      .where(eq(schema.directMessage.id, dmId))
      .limit(1);

    if (!dm) throw new NotFoundException('Message not found');
    if (dm.authorId !== userId) throw new ForbiddenException('Cannot delete others messages');

    await this.db
      .update(schema.directMessage)
      .set({ deletedAt: new Date(), content: '', updatedAt: new Date() })
      .where(eq(schema.directMessage.id, dmId));
  }

  async addReaction(dmId: string, userId: string, emoji: string) {
    const existing = await this.db
      .select()
      .from(schema.dmReaction)
      .where(
        eq(schema.dmReaction.dmId, dmId),
      )
      .then((rows) => rows.find((r) => r.userId === userId && r.emoji === emoji));

    if (existing) {
      await this.db
        .delete(schema.dmReaction)
        .where(eq(schema.dmReaction.id, existing.id));
      return { removed: true };
    }

    const [reaction] = await this.db
      .insert(schema.dmReaction)
      .values({ dmId, userId, emoji })
      .returning();

    return reaction;
  }
}
