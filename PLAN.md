# SendMe — Discord-like Chat App Implementation Plan

## Stack
- **Frontend**: Next.js 16, React 19, TypeScript strict, Tailwind v4, shadcn/ui, lucide-react (animated), Geist font
- **Backend**: NestJS 11, Better Auth 1.6, Drizzle ORM, PostgreSQL (Supabase)
- **Realtime**: NestJS WebSocket Gateway (socket.io)
- **Storage**: Supabase Storage (avatars, chat images)
- **Auth**: Better Auth (already working — OAuth, passkeys, email/password)
- **Deploy**: Frontend → Vercel, Backend → Fly.io

---

## Stage 1 — Database Schema Expansion
File: `nest-auth-backend/src/db/schema.ts`

New tables:
- `userProfile` — username, displayName, avatarUrl, bio, status, theme prefs
- `server` — id, name, icon, ownerId, inviteCode, createdAt
- `serverMember` — serverId, userId, role (owner/admin/member), nickname, joinedAt
- `channel` — serverId, name, type (text/voice/announcement), topic, position, isPrivate
- `message` — channelId, authorId, content, type, replyToId, editedAt, deletedAt
- `messageAttachment` — messageId, url, mimeType, filename, size
- `messageReaction` — messageId, userId, emoji, createdAt
- `messageMention` — messageId, mentionedUserId
- `conversation` — between users (DMs), participantIds
- `directMessage` — conversationId, authorId, content, replyToId, editedAt, deletedAt
- `dmReaction` — dmId, userId, emoji

New drizzle migration: `0005_chat_schema.sql`

---

## Stage 2 — NestJS Backend Modules

New modules:
- `UsersModule` — GET/PATCH profile, avatar upload (Supabase Storage), custom username
- `ServersModule` — CRUD servers, join/leave, invite codes, members
- `ChannelsModule` — CRUD channels per server, permissions
- `MessagesModule` — CRUD messages, pagination, reactions, mentions, attachments
- `DirectMessagesModule` — DM conversations between users, read receipts
- `ChatGateway` — Socket.io WebSocket gateway for realtime:
  - `message:send`, `message:edit`, `message:delete`
  - `reaction:add`, `reaction:remove`
  - `typing:start`, `typing:stop`
  - `presence:update` (online/offline/away)
  - `dm:send`, `dm:delete`
- `UploadModule` — Supabase Storage integration (avatars, images)
- `SearchModule` — search messages and users by @username

New packages:
- `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`
- `@supabase/supabase-js` (storage)
- `multer`, `@types/multer` (file upload handling)
- `nanoid` (invite codes)

---

## Stage 3 — Frontend Setup

- Init shadcn/ui in frontend (`npx shadcn@latest init`)
- Install: `lucide-react`, `socket.io-client`, `@supabase/supabase-js`, `zustand`
- Add Geist font (open source via `geist` npm package, not Google Fonts)
- Global CSS: Discord-inspired dark theme tokens via Tailwind v4 CSS vars
- Update `layout.tsx` with font + providers
- Add `AuthProvider`, `SocketProvider`, `ThemeProvider` wrappers

---

## Stage 4 — Chat UI Components

### Layout
- `AppShell` — left sidebar (servers), main area (channels + chat), right sidebar (members)
- `ServerSidebar` — server list (icon buttons), add server button
- `ChannelSidebar` — server channels list, DM list, user card at bottom
- `ChatArea` — message list + input + toolbar
- `MembersPanel` — online/offline member list

### Components
- `MessageBubble` — content, reactions, reply preview, attachment, edit/delete context menu
- `MessageInput` — rich input with emoji picker, @mention autocomplete, file attach, send
- `EmojiPicker` — custom emoji picker with categories
- `UserAvatar` — with online status indicator
- `ServerIcon` — server avatar with unread badge
- `ReactionBar` — emoji reactions on messages
- `TypingIndicator` — "user is typing..." animated dots
- `UserProfileModal` — view/edit own profile, change username, upload avatar
- `ContextMenu` — right-click menu for messages (edit, delete, react, copy, reply)

### Pages
- `/` → redirect to first server or DMs
- `/channels/[serverId]/[channelId]` — main chat page
- `/dm/[conversationId]` — direct messages
- `/servers/create` — create new server modal
- `/@me` — user profile page

---

## Stage 5 — Realtime Integration

- Socket.io client setup in `SocketProvider`
- `useChat` hook — connect, join room, send/receive messages
- `usePresence` hook — track online users
- `useTyping` hook — debounced typing events
- Optimistic updates via Zustand store
- Message pagination (infinite scroll, load older messages)

---

## Stage 6 — Deploy

### Backend (Fly.io)
- Update `fly.toml` with new env vars
- `fly secrets set SUPABASE_URL=... SUPABASE_ANON_KEY=...`
- `fly deploy` from `nest-auth-backend/`
- Run `drizzle-kit push` against production DB

### Frontend (Vercel)
- Connect GitHub repo to Vercel
- Set env vars: `NEXT_PUBLIC_AUTH_BASE_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SOCKET_URL`
- `vercel --prod` from `frontend/`

---

## Env Variables Reference

### Backend (.env additions)
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=xxx
SUPABASE_STORAGE_BUCKET=sendme-uploads
```

### Frontend (.env.local additions)
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000
```
