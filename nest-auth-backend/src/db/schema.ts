import { relations } from 'drizzle-orm';
import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uuid,
  index,
  pgEnum,
  jsonb,
} from 'drizzle-orm/pg-core';

// ─── Enums ────────────────────────────────────────────────────────────────────
export const memberRoleEnum = pgEnum('member_role', [
  'owner',
  'admin',
  'member',
]);
export const channelTypeEnum = pgEnum('channel_type', [
  'text',
  'voice',
  'announcement',
  'dm',
]);
export const messageTypeEnum = pgEnum('message_type', [
  'text',
  'image',
  'file',
  'system',
  'reply',
]);
export const userStatusEnum = pgEnum('user_status', [
  'online',
  'idle',
  'dnd',
  'offline',
]);

// Your custom table
export const appUsers = pgTable('app_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// Better Auth tables
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  role: text('role'),
  banned: boolean('banned').default(false),
  banReason: text('ban_reason'),
  banExpires: timestamp('ban_expires'),
  lastLoginMethod: text('last_login_method'),
});

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    impersonatedBy: text('impersonated_by'),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
);

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('account_userId_idx').on(table.userId)],
);

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
);

export const passkey = pgTable(
  'passkey',
  {
    id: text('id').primaryKey(),
    name: text('name'),
    publicKey: text('public_key').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    credentialID: text('credential_id').notNull(),
    counter: integer('counter').notNull(),
    deviceType: text('device_type').notNull(),
    backedUp: boolean('backed_up').notNull(),
    transports: text('transports'),
    createdAt: timestamp('created_at'),
    aaguid: text('aaguid'),
  },
  (table) => [
    index('passkey_userId_idx').on(table.userId),
    index('passkey_credentialID_idx').on(table.credentialID),
  ],
);

// JWT JWKS table — required by better-auth jwt plugin
export const jwks = pgTable('jwks', {
  id: text('id').primaryKey(),
  publicKey: text('public_key').notNull(),
  privateKey: text('private_key').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at'),
});

// ─── User Profile (extends Better Auth user) ──────────────────────────────────
export const userProfile = pgTable(
  'user_profile',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: 'cascade' }),
    username: text('username').unique(), // custom @username
    displayName: text('display_name'),
    avatarUrl: text('avatar_url'),
    bannerUrl: text('banner_url'),
    bio: text('bio'),
    status: userStatusEnum('status').default('offline').notNull(),
    customStatus: text('custom_status'), // e.g. "Working on SendMe 🚀"
    theme: text('theme').default('dark'), // dark | light | system
    accentColor: text('accent_color'), // hex color
    locale: text('locale').default('en'),
    notifications: jsonb('notifications').$type<{
      desktopEnabled: boolean;
      soundEnabled: boolean;
      mentionsOnly: boolean;
    }>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('user_profile_userId_idx').on(table.userId),
    index('user_profile_username_idx').on(table.username),
  ],
);

// ─── Servers (guilds) ─────────────────────────────────────────────────────────
export const server = pgTable(
  'server',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    description: text('description'),
    iconUrl: text('icon_url'),
    bannerUrl: text('banner_url'),
    ownerId: text('owner_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    inviteCode: text('invite_code').unique(),
    isPublic: boolean('is_public').default(false).notNull(),
    memberCount: integer('member_count').default(1).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('server_ownerId_idx').on(table.ownerId),
    index('server_inviteCode_idx').on(table.inviteCode),
  ],
);

// ─── Server Members ───────────────────────────────────────────────────────────
export const serverMember = pgTable(
  'server_member',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    serverId: uuid('server_id')
      .notNull()
      .references(() => server.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: memberRoleEnum('role').default('member').notNull(),
    nickname: text('nickname'), // per-server nickname
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
    mutedUntil: timestamp('muted_until'),
    isBanned: boolean('is_banned').default(false).notNull(),
  },
  (table) => [
    index('server_member_serverId_idx').on(table.serverId),
    index('server_member_userId_idx').on(table.userId),
    index('server_member_serverId_userId_idx').on(
      table.serverId,
      table.userId,
    ),
  ],
);

// ─── Channels ─────────────────────────────────────────────────────────────────
export const channel = pgTable(
  'channel',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    serverId: uuid('server_id')
      .notNull()
      .references(() => server.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    topic: text('topic'),
    type: channelTypeEnum('type').default('text').notNull(),
    position: integer('position').default(0).notNull(),
    isPrivate: boolean('is_private').default(false).notNull(),
    slowModeSeconds: integer('slow_mode_seconds').default(0).notNull(),
    lastMessageAt: timestamp('last_message_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('channel_serverId_idx').on(table.serverId),
    index('channel_serverId_position_idx').on(
      table.serverId,
      table.position,
    ),
  ],
);

// ─── Messages ─────────────────────────────────────────────────────────────────
export const message = pgTable(
  'message',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    channelId: uuid('channel_id')
      .notNull()
      .references(() => channel.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'set null' }),
    content: text('content'),
    type: messageTypeEnum('type').default('text').notNull(),
    replyToId: uuid('reply_to_id'), // self-ref set below via relations
    isPinned: boolean('is_pinned').default(false).notNull(),
    editedAt: timestamp('edited_at'),
    deletedAt: timestamp('deleted_at'), // soft delete
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('message_channelId_idx').on(table.channelId),
    index('message_authorId_idx').on(table.authorId),
    index('message_createdAt_idx').on(table.createdAt),
    index('message_channelId_createdAt_idx').on(
      table.channelId,
      table.createdAt,
    ),
  ],
);

// ─── Message Attachments ──────────────────────────────────────────────────────
export const messageAttachment = pgTable(
  'message_attachment',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => message.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    filename: text('filename').notNull(),
    mimeType: text('mime_type').notNull(),
    size: integer('size').notNull(), // bytes
    width: integer('width'), // for images
    height: integer('height'), // for images
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('message_attachment_messageId_idx').on(table.messageId)],
);

// ─── Message Reactions ────────────────────────────────────────────────────────
export const messageReaction = pgTable(
  'message_reaction',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => message.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(), // unicode emoji or custom :name:
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('message_reaction_messageId_idx').on(table.messageId),
    index('message_reaction_messageId_emoji_idx').on(
      table.messageId,
      table.emoji,
    ),
  ],
);

// ─── Message Mentions ─────────────────────────────────────────────────────────
export const messageMention = pgTable(
  'message_mention',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => message.id, { onDelete: 'cascade' }),
    mentionedUserId: text('mentioned_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    index('message_mention_messageId_idx').on(table.messageId),
    index('message_mention_mentionedUserId_idx').on(table.mentionedUserId),
  ],
);

// ─── Direct Message Conversations ─────────────────────────────────────────────
export const conversation = pgTable(
  'conversation',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    // store sorted participant ids as array for lookup
    participantIds: text('participant_ids').array().notNull(),
    lastMessageAt: timestamp('last_message_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
);

// ─── Direct Messages ──────────────────────────────────────────────────────────
export const directMessage = pgTable(
  'direct_message',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversation.id, { onDelete: 'cascade' }),
    authorId: text('author_id')
      .notNull()
      .references(() => user.id, { onDelete: 'set null' }),
    content: text('content'),
    type: messageTypeEnum('type').default('text').notNull(),
    replyToId: uuid('reply_to_id'),
    editedAt: timestamp('edited_at'),
    deletedAt: timestamp('deleted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('direct_message_conversationId_idx').on(table.conversationId),
    index('direct_message_createdAt_idx').on(table.createdAt),
  ],
);

// ─── DM Reactions ─────────────────────────────────────────────────────────────
export const dmReaction = pgTable(
  'dm_reaction',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dmId: uuid('dm_id')
      .notNull()
      .references(() => directMessage.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('dm_reaction_dmId_idx').on(table.dmId),
  ],
);

// ─── DM Attachments ───────────────────────────────────────────────────────────
export const dmAttachment = pgTable(
  'dm_attachment',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dmId: uuid('dm_id')
      .notNull()
      .references(() => directMessage.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    filename: text('filename').notNull(),
    mimeType: text('mime_type').notNull(),
    size: integer('size').notNull(),
    width: integer('width'),
    height: integer('height'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('dm_attachment_dmId_idx').on(table.dmId)],
);

// ─── Relations (all declared after tables to avoid TDZ errors) ─────────────────

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  passkeys: many(passkey),
  profile: one(userProfile, {
    fields: [user.id],
    references: [userProfile.userId],
  }),
  ownedServers: many(server),
  serverMemberships: many(serverMember),
  messages: many(message),
  directMessages: many(directMessage),
  messageReactions: many(messageReaction),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const passkeyRelations = relations(passkey, ({ one }) => ({
  user: one(user, { fields: [passkey.userId], references: [user.id] }),
}));

export const userProfileRelations = relations(userProfile, ({ one }) => ({
  user: one(user, { fields: [userProfile.userId], references: [user.id] }),
}));

export const serverRelations = relations(server, ({ one, many }) => ({
  owner: one(user, { fields: [server.ownerId], references: [user.id] }),
  members: many(serverMember),
  channels: many(channel),
}));

export const serverMemberRelations = relations(serverMember, ({ one }) => ({
  server: one(server, {
    fields: [serverMember.serverId],
    references: [server.id],
  }),
  user: one(user, { fields: [serverMember.userId], references: [user.id] }),
}));

export const channelRelations = relations(channel, ({ one, many }) => ({
  server: one(server, {
    fields: [channel.serverId],
    references: [server.id],
  }),
  messages: many(message),
}));

export const messageRelations = relations(message, ({ one, many }) => ({
  channel: one(channel, {
    fields: [message.channelId],
    references: [channel.id],
  }),
  author: one(user, { fields: [message.authorId], references: [user.id] }),
  replyTo: one(message, {
    fields: [message.replyToId],
    references: [message.id],
    relationName: 'replyTo',
  }),
  replies: many(message, { relationName: 'replyTo' }),
  attachments: many(messageAttachment),
  reactions: many(messageReaction),
  mentions: many(messageMention),
}));

export const messageAttachmentRelations = relations(
  messageAttachment,
  ({ one }) => ({
    message: one(message, {
      fields: [messageAttachment.messageId],
      references: [message.id],
    }),
  }),
);

export const messageReactionRelations = relations(
  messageReaction,
  ({ one }) => ({
    message: one(message, {
      fields: [messageReaction.messageId],
      references: [message.id],
    }),
    user: one(user, {
      fields: [messageReaction.userId],
      references: [user.id],
    }),
  }),
);

export const messageMentionRelations = relations(
  messageMention,
  ({ one }) => ({
    message: one(message, {
      fields: [messageMention.messageId],
      references: [message.id],
    }),
    mentionedUser: one(user, {
      fields: [messageMention.mentionedUserId],
      references: [user.id],
    }),
  }),
);

export const conversationRelations = relations(conversation, ({ many }) => ({
  messages: many(directMessage),
}));

export const directMessageRelations = relations(
  directMessage,
  ({ one, many }) => ({
    conversation: one(conversation, {
      fields: [directMessage.conversationId],
      references: [conversation.id],
    }),
    author: one(user, {
      fields: [directMessage.authorId],
      references: [user.id],
    }),
    replyTo: one(directMessage, {
      fields: [directMessage.replyToId],
      references: [directMessage.id],
      relationName: 'dmReplyTo',
    }),
    replies: many(directMessage, { relationName: 'dmReplyTo' }),
    reactions: many(dmReaction),
    attachments: many(dmAttachment),
  }),
);

export const dmReactionRelations = relations(dmReaction, ({ one }) => ({
  dm: one(directMessage, {
    fields: [dmReaction.dmId],
    references: [directMessage.id],
  }),
  user: one(user, { fields: [dmReaction.userId], references: [user.id] }),
}));

export const dmAttachmentRelations = relations(dmAttachment, ({ one }) => ({
  dm: one(directMessage, {
    fields: [dmAttachment.dmId],
    references: [directMessage.id],
  }),
}));
