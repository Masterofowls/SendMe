'use client';

import { useEffect, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { useChatStore } from '@/lib/store';
import { getSocket } from '@/lib/socket';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import { useTyping } from '@/hooks/useTyping';
import type { DirectMessage } from '@/lib/store';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export function DmArea({ userId }: { userId: string }) {
  const { data: session } = useSession();
  const {
    conversations,
    dmMessages,
    setDmMessages,
    appendDmMessage,
    setIsLoadingMessages,
  } = useChatStore();

  // Find or determine conversation id
  const conversation = conversations.find((c) =>
    c.participantIds.includes(userId),
  );
  const convId = conversation?.id;
  const msgs = convId ? (dmMessages[convId] ?? []) : [];

  useTyping(convId);

  // Adapt DMs to Message shape for MessageList
  const asMessages = msgs.map((dm) => ({
    id: dm.id,
    channelId: convId ?? '',
    authorId: dm.authorId,
    authorName: dm.authorName,
    authorAvatar: dm.authorAvatar,
    content: dm.content,
    createdAt: dm.createdAt,
    editedAt: dm.editedAt,
    deletedAt: dm.deletedAt,
    isPinned: false,
    replyToId: null,
    reactions: dm.reactions,
    attachments: [],
  }));

  useEffect(() => {
    if (!convId || !session) return;
    setIsLoadingMessages(true);
    fetch(`${API}/direct-messages/conversation/${convId}`, {
      credentials: 'include',
    })
      .then((r) => r.json())
      .then((data: DirectMessage[]) =>
        setDmMessages(convId, Array.isArray(data) ? data : []),
      )
      .catch(() => setDmMessages(convId, []))
      .finally(() => setIsLoadingMessages(false));
  }, [convId, session, setDmMessages, setIsLoadingMessages]);

  // WebSocket
  useEffect(() => {
    if (!convId) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit('dm:join', { conversationId: convId });

    const onDm = (msg: DirectMessage) => appendDmMessage(convId, msg);
    socket.on('dm:new', onDm);
    return () => {
      socket.off('dm:new', onDm);
    };
  }, [convId, appendDmMessage]);

  const handleSend = useCallback(
    (content: string) => {
      const socket = getSocket();
      if (!socket || !content.trim()) return;
      socket.emit('dm:send', { receiverId: userId, content });
    },
    [userId],
  );

  const otherName =
    conversation?.participantNames?.[userId] ?? 'User';

  return (
    <main className='flex flex-1 flex-col overflow-hidden'>
      <header className='flex h-12 items-center gap-3 border-b border-black/20 px-4 shadow-md'>
        <div className='h-8 w-8 rounded-full bg-indigo-600' />
        <span className='font-semibold text-white'>{otherName}</span>
      </header>
      <MessageList messages={asMessages} channelId={convId ?? ''} />
      <TypingIndicator roomId={convId} />
      <MessageInput onSend={handleSend} channelId={convId ?? userId} placeholder={`Message @${otherName}`} />
    </main>
  );
}
