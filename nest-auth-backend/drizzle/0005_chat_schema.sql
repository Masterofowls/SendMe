-- SendMe chat schema migration
-- Adds: enums, userProfile, server, serverMember, channel, message,
--        messageAttachment, messageReaction, messageMention,
--        conversation, directMessage, dmReaction, dmAttachment

DO $$ BEGIN
  CREATE TYPE "member_role" AS ENUM ('owner', 'admin', 'member');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "channel_type" AS ENUM ('text', 'voice', 'announcement', 'dm');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "message_type" AS ENUM ('text', 'image', 'file', 'system', 'reply');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "user_status" AS ENUM ('online', 'idle', 'dnd', 'offline');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- User Profile
CREATE TABLE IF NOT EXISTS "user_profile" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "user_id" text NOT NULL UNIQUE REFERENCES "user"("id") ON DELETE CASCADE,
  "username" text UNIQUE,
  "display_name" text,
  "avatar_url" text,
  "banner_url" text,
  "bio" text,
  "status" "user_status" DEFAULT 'offline' NOT NULL,
  "custom_status" text,
  "theme" text DEFAULT 'dark',
  "accent_color" text,
  "locale" text DEFAULT 'en',
  "notifications" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "user_profile_userId_idx" ON "user_profile"("user_id");
CREATE INDEX IF NOT EXISTS "user_profile_username_idx" ON "user_profile"("username");

-- Server
CREATE TABLE IF NOT EXISTS "server" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "name" text NOT NULL,
  "description" text,
  "icon_url" text,
  "banner_url" text,
  "owner_id" text NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "invite_code" text UNIQUE,
  "is_public" boolean DEFAULT false NOT NULL,
  "member_count" integer DEFAULT 1 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "server_ownerId_idx" ON "server"("owner_id");
CREATE INDEX IF NOT EXISTS "server_inviteCode_idx" ON "server"("invite_code");

-- Server Member
CREATE TABLE IF NOT EXISTS "server_member" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "server_id" uuid NOT NULL REFERENCES "server"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "role" "member_role" DEFAULT 'member' NOT NULL,
  "nickname" text,
  "joined_at" timestamp DEFAULT now() NOT NULL,
  "muted_until" timestamp,
  "is_banned" boolean DEFAULT false NOT NULL
);
CREATE INDEX IF NOT EXISTS "server_member_serverId_idx" ON "server_member"("server_id");
CREATE INDEX IF NOT EXISTS "server_member_userId_idx" ON "server_member"("user_id");
CREATE INDEX IF NOT EXISTS "server_member_serverId_userId_idx" ON "server_member"("server_id", "user_id");

-- Channel
CREATE TABLE IF NOT EXISTS "channel" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "server_id" uuid NOT NULL REFERENCES "server"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "topic" text,
  "type" "channel_type" DEFAULT 'text' NOT NULL,
  "position" integer DEFAULT 0 NOT NULL,
  "is_private" boolean DEFAULT false NOT NULL,
  "slow_mode_seconds" integer DEFAULT 0 NOT NULL,
  "last_message_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "channel_serverId_idx" ON "channel"("server_id");
CREATE INDEX IF NOT EXISTS "channel_serverId_position_idx" ON "channel"("server_id", "position");

-- Message
CREATE TABLE IF NOT EXISTS "message" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "channel_id" uuid NOT NULL REFERENCES "channel"("id") ON DELETE CASCADE,
  "author_id" text NOT NULL REFERENCES "user"("id") ON DELETE SET NULL,
  "content" text,
  "type" "message_type" DEFAULT 'text' NOT NULL,
  "reply_to_id" uuid REFERENCES "message"("id") ON DELETE SET NULL,
  "is_pinned" boolean DEFAULT false NOT NULL,
  "edited_at" timestamp,
  "deleted_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "message_channelId_idx" ON "message"("channel_id");
CREATE INDEX IF NOT EXISTS "message_authorId_idx" ON "message"("author_id");
CREATE INDEX IF NOT EXISTS "message_createdAt_idx" ON "message"("created_at");
CREATE INDEX IF NOT EXISTS "message_channelId_createdAt_idx" ON "message"("channel_id", "created_at");

-- Message Attachment
CREATE TABLE IF NOT EXISTS "message_attachment" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "message_id" uuid NOT NULL REFERENCES "message"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "filename" text NOT NULL,
  "mime_type" text NOT NULL,
  "size" integer NOT NULL,
  "width" integer,
  "height" integer,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "message_attachment_messageId_idx" ON "message_attachment"("message_id");

-- Message Reaction
CREATE TABLE IF NOT EXISTS "message_reaction" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "message_id" uuid NOT NULL REFERENCES "message"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "emoji" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "message_reaction_messageId_idx" ON "message_reaction"("message_id");
CREATE INDEX IF NOT EXISTS "message_reaction_messageId_emoji_idx" ON "message_reaction"("message_id", "emoji");

-- Message Mention
CREATE TABLE IF NOT EXISTS "message_mention" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "message_id" uuid NOT NULL REFERENCES "message"("id") ON DELETE CASCADE,
  "mentioned_user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "message_mention_messageId_idx" ON "message_mention"("message_id");
CREATE INDEX IF NOT EXISTS "message_mention_mentionedUserId_idx" ON "message_mention"("mentioned_user_id");

-- Conversation (DMs)
CREATE TABLE IF NOT EXISTS "conversation" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "participant_ids" text[] NOT NULL,
  "last_message_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

-- Direct Message
CREATE TABLE IF NOT EXISTS "direct_message" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "conversation_id" uuid NOT NULL REFERENCES "conversation"("id") ON DELETE CASCADE,
  "author_id" text NOT NULL REFERENCES "user"("id") ON DELETE SET NULL,
  "content" text,
  "type" "message_type" DEFAULT 'text' NOT NULL,
  "reply_to_id" uuid REFERENCES "direct_message"("id") ON DELETE SET NULL,
  "edited_at" timestamp,
  "deleted_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "direct_message_conversationId_idx" ON "direct_message"("conversation_id");
CREATE INDEX IF NOT EXISTS "direct_message_createdAt_idx" ON "direct_message"("created_at");

-- DM Reaction
CREATE TABLE IF NOT EXISTS "dm_reaction" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "dm_id" uuid NOT NULL REFERENCES "direct_message"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "emoji" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "dm_reaction_dmId_idx" ON "dm_reaction"("dm_id");

-- DM Attachment
CREATE TABLE IF NOT EXISTS "dm_attachment" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "dm_id" uuid NOT NULL REFERENCES "direct_message"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "filename" text NOT NULL,
  "mime_type" text NOT NULL,
  "size" integer NOT NULL,
  "width" integer,
  "height" integer,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "dm_attachment_dmId_idx" ON "dm_attachment"("dm_id");
