import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Server {
  id: string;
  name: string;
  icon?: string | null;
  isPublic: boolean;
}

export interface Channel {
  id: string;
  serverId: string;
  name: string;
  type: 'text' | 'voice' | 'announcement';
  topic?: string | null;
}

export interface Message {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  deletedAt?: string | null;
  isPinned: boolean;
  replyToId?: string | null;
  reactions: Reaction[];
  attachments: Attachment[];
}

export interface Reaction {
  emoji: string;
  count: number;
  userIds: string[];
}

export interface Attachment {
  id: string;
  url: string;
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  content: string;
  createdAt: string;
  editedAt?: string | null;
  deletedAt?: string | null;
  reactions: Reaction[];
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  participantAvatars: Record<string, string | null>;
  lastMessage?: string;
  lastMessageAt?: string;
}

export interface TypingUser {
  userId: string;
  userName: string;
}

// ─── Store ────────────────────────────────────────────────────────────────────

interface ChatState {
  // Navigation
  activeServerId: string | null;
  activeChannelId: string | null;
  activeConversationId: string | null;

  // Data
  servers: Server[];
  channels: Record<string, Channel[]>; // keyed by serverId
  messages: Record<string, Message[]>; // keyed by channelId
  dmMessages: Record<string, DirectMessage[]>; // keyed by conversationId
  conversations: Conversation[];

  // Presence & typing
  typingUsers: Record<string, TypingUser[]>; // keyed by channelId or conversationId
  onlineUserIds: Set<string>;

  // UI
  isLoadingMessages: boolean;

  // Actions
  setActiveServer: (id: string | null) => void;
  setActiveChannel: (id: string | null) => void;
  setActiveConversation: (id: string | null) => void;

  setServers: (servers: Server[]) => void;
  setChannels: (serverId: string, channels: Channel[]) => void;

  setMessages: (channelId: string, messages: Message[]) => void;
  appendMessage: (channelId: string, message: Message) => void;
  updateMessage: (channelId: string, message: Message) => void;
  deleteMessage: (channelId: string, messageId: string) => void;

  setDmMessages: (convId: string, messages: DirectMessage[]) => void;
  appendDmMessage: (convId: string, message: DirectMessage) => void;

  setConversations: (conversations: Conversation[]) => void;

  setTypingUsers: (roomId: string, users: TypingUser[]) => void;
  setOnlineUsers: (ids: string[]) => void;
  setIsLoadingMessages: (v: boolean) => void;
}

export const useChatStore = create<ChatState>()(
  immer((set) => ({
    activeServerId: null,
    activeChannelId: null,
    activeConversationId: null,
    servers: [],
    channels: {},
    messages: {},
    dmMessages: {},
    conversations: [],
    typingUsers: {},
    onlineUserIds: new Set(),
    isLoadingMessages: false,

    setActiveServer: (id) => set((s) => { s.activeServerId = id; }),
    setActiveChannel: (id) => set((s) => { s.activeChannelId = id; }),
    setActiveConversation: (id) => set((s) => { s.activeConversationId = id; }),

    setServers: (servers) => set((s) => { s.servers = servers; }),
    setChannels: (serverId, channels) => set((s) => { s.channels[serverId] = channels; }),

    setMessages: (channelId, messages) =>
      set((s) => { s.messages[channelId] = messages; }),
    appendMessage: (channelId, message) =>
      set((s) => {
        if (!s.messages[channelId]) s.messages[channelId] = [];
        s.messages[channelId].push(message);
      }),
    updateMessage: (channelId, message) =>
      set((s) => {
        const idx = s.messages[channelId]?.findIndex((m) => m.id === message.id);
        if (idx !== undefined && idx >= 0) s.messages[channelId][idx] = message;
      }),
    deleteMessage: (channelId, messageId) =>
      set((s) => {
        const idx = s.messages[channelId]?.findIndex((m) => m.id === messageId);
        if (idx !== undefined && idx >= 0) {
          s.messages[channelId][idx].deletedAt = new Date().toISOString();
        }
      }),

    setDmMessages: (convId, messages) =>
      set((s) => { s.dmMessages[convId] = messages; }),
    appendDmMessage: (convId, message) =>
      set((s) => {
        if (!s.dmMessages[convId]) s.dmMessages[convId] = [];
        s.dmMessages[convId].push(message);
      }),

    setConversations: (conversations) =>
      set((s) => { s.conversations = conversations; }),

    setTypingUsers: (roomId, users) =>
      set((s) => { s.typingUsers[roomId] = users; }),
    setOnlineUsers: (ids) =>
      set((s) => { s.onlineUserIds = new Set(ids); }),
    setIsLoadingMessages: (v) =>
      set((s) => { s.isLoadingMessages = v; }),
  })),
);
