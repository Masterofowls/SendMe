import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from '../messages/messages.service';
import { DirectMessagesService } from '../direct-messages/direct-messages.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSocketMap = new Map<string, string>(); // userId -> socketId

  constructor(
    private readonly messagesService: MessagesService,
    private readonly dmService: DirectMessagesService,
  ) {}

  handleConnection(client: AuthenticatedSocket) {
    // userId passed in auth handshake: socket.auth = { userId }
    const userId = client.handshake.auth?.userId as string | undefined;
    if (userId) {
      client.userId = userId;
      this.userSocketMap.set(userId, client.id);
      client.emit('connected', { socketId: client.id });
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.userSocketMap.delete(client.userId);
      this.server.emit('presence:update', { userId: client.userId, status: 'offline' });
    }
  }

  // --- Channel rooms ---

  @SubscribeMessage('channel:join')
  handleJoinChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() channelId: string,
  ) {
    client.join(`channel:${channelId}`);
    return { joined: channelId };
  }

  @SubscribeMessage('channel:leave')
  handleLeaveChannel(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() channelId: string,
  ) {
    client.leave(`channel:${channelId}`);
    return { left: channelId };
  }

  // --- Channel messages ---

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    payload: {
      channelId: string;
      content: string;
      replyToId?: string;
      mentionedUserIds?: string[];
    },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const msg = await this.messagesService.send(
      payload.channelId,
      userId,
      payload.content,
      payload.replyToId,
      undefined,
      payload.mentionedUserIds,
    );

    this.server
      .to(`channel:${payload.channelId}`)
      .emit('message:new', msg);

    return msg;
  }

  @SubscribeMessage('message:edit')
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string; content: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const msg = await this.messagesService.edit(payload.messageId, userId, payload.content);

    // Broadcast to all users who have joined the channel room
    // We need the channelId — it's in the message object
    this.server
      .to(`channel:${msg.channelId}`)
      .emit('message:edited', msg);

    return msg;
  }

  @SubscribeMessage('message:delete')
  async handleDeleteMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string; channelId: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    await this.messagesService.delete(payload.messageId, userId);

    this.server
      .to(`channel:${payload.channelId}`)
      .emit('message:deleted', { messageId: payload.messageId, channelId: payload.channelId });

    return { deleted: payload.messageId };
  }

  @SubscribeMessage('message:react')
  async handleReaction(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { messageId: string; channelId: string; emoji: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const result = await this.messagesService.addReaction(
      payload.messageId,
      userId,
      payload.emoji,
    );

    const event = (result as any).removed ? 'reaction:removed' : 'reaction:added';
    this.server
      .to(`channel:${payload.channelId}`)
      .emit(event, { messageId: payload.messageId, userId, emoji: payload.emoji });

    return result;
  }

  // --- Typing ---

  @SubscribeMessage('typing:start')
  handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() channelId: string,
  ) {
    client.to(`channel:${channelId}`).emit('typing:start', {
      channelId,
      userId: client.userId,
    });
  }

  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() channelId: string,
  ) {
    client.to(`channel:${channelId}`).emit('typing:stop', {
      channelId,
      userId: client.userId,
    });
  }

  // --- Presence ---

  @SubscribeMessage('presence:set')
  handlePresence(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() status: 'online' | 'idle' | 'dnd' | 'offline',
  ) {
    this.server.emit('presence:update', { userId: client.userId, status });
    return { ok: true };
  }

  // --- Direct Messages ---

  @SubscribeMessage('dm:join')
  handleJoinDm(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() conversationId: string,
  ) {
    client.join(`dm:${conversationId}`);
    return { joined: conversationId };
  }

  @SubscribeMessage('dm:send')
  async handleSendDm(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { conversationId: string; content: string; replyToId?: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const dm = await this.dmService.send(
      payload.conversationId,
      userId,
      payload.content,
      payload.replyToId,
    );

    this.server.to(`dm:${payload.conversationId}`).emit('dm:new', dm);

    return dm;
  }

  @SubscribeMessage('dm:edit')
  async handleEditDm(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { dmId: string; conversationId: string; content: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const dm = await this.dmService.edit(payload.dmId, userId, payload.content);
    this.server.to(`dm:${payload.conversationId}`).emit('dm:edited', dm);
    return dm;
  }

  @SubscribeMessage('dm:delete')
  async handleDeleteDm(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { dmId: string; conversationId: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    await this.dmService.delete(payload.dmId, userId);
    this.server
      .to(`dm:${payload.conversationId}`)
      .emit('dm:deleted', { dmId: payload.dmId });

    return { deleted: payload.dmId };
  }

  @SubscribeMessage('dm:react')
  async handleDmReaction(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { dmId: string; conversationId: string; emoji: string },
  ) {
    const userId = client.userId;
    if (!userId) return { error: 'Not authenticated' };

    const result = await this.dmService.addReaction(payload.dmId, userId, payload.emoji);
    const event = (result as any).removed ? 'dm:reaction:removed' : 'dm:reaction:added';
    this.server
      .to(`dm:${payload.conversationId}`)
      .emit(event, { dmId: payload.dmId, userId, emoji: payload.emoji });

    return result;
  }
}
