'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useSession } from '@/lib/auth-client';
import { useChatStore } from '@/lib/store';
import { getSocket } from '@/lib/socket';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import { Hash, Users } from 'lucide-react';
import { useTyping } from '@/hooks/useTyping';
import type { Message } from '@/lib/store';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export function ChatArea({
  channelId,
  serverId,
}: {
  channelId: string;
  serverId: string;
}) {
  const { data: session } = useSession();
  const {
    messages,
    setMessages,
    appendMessage,
    updateMessage,
    deleteMessage,
    setActiveChannel,
    channels,
    setIsLoadingMessages,
  } = useChatStore();

  const channel = channels[serverId]?.find((c) => c.id === channelId);
  const msgs = messages[channelId] ?? [];

  useTyping(channelId);

  // Load messages
  useEffect(() => {
    if (!channelId || !session) return;
    setActiveChannel(channelId);
    setIsLoadingMessages(true);
    fetch(`${API}/messages/channel/${channelId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data: Message[]) => setMessages(channelId, Array.isArray(data) ? data : []))
      .catch(() => setMessages(channelId, []))
      .finally(() => setIsLoadingMessages(false));
  }, [channelId, session, setMessages, setActiveChannel, setIsLoadingMessages]);

  // WebSocket events
  useEffect(() => {
    if (!channelId || !session) return;
    const socket = getSocket();
    if (!socket) return;

    socket.emit('channel:join', { channelId });

    const onMessage = (msg: Message) => appendMessage(channelId, msg);
    const onEdit = (msg: Message) => updateMessage(channelId, msg);
    const onDelete = ({ messageId }: { messageId: string }) =>
      deleteMessage(channelId, messageId);

    socket.on('message:new', onMessage);
    socket.on('message:updated', onEdit);
    socket.on('message:deleted', onDelete);

    return () => {
      socket.emit('channel:leave', { channelId });
      socket.off('message:new', onMessage);
      socket.off('message:updated', onEdit);
      socket.off('message:deleted', onDelete);
    };
  }, [channelId, session, appendMessage, updateMessage, deleteMessage]);

  const handleSend = useCallback(
    (content: string) => {
      const socket = getSocket();
      if (!socket || !content.trim()) return;
      socket.emit('message:send', { channelId, content });
    },
    [channelId],
  );

  return (
    <main className='flex flex-1 flex-col overflow-hidden'>
      {/* Channel header */}
      <header className='flex h-12 items-center gap-2 border-b border-black/20 px-4 shadow-md'>
        <Hash className='h-5 w-5 text-[#80848e]' />
        <span className='font-semibold text-white'>
          {channel?.name ?? 'channel'}
        </span>
        {channel?.topic && (
          <>
            <div className='mx-2 h-4 w-px bg-[#35363c]' />
            <span className='truncate text-sm text-[#949ba4]'>{channel.topic}</span>
          </>
        )}
        <div className='ml-auto flex items-center gap-3 text-[#b5bac1]'>
          <Users className='h-5 w-5 hover:text-white cursor-pointer' />
        </div>
      </header>

      <MessageList messages={msgs} channelId={channelId} />
      <TypingIndicator roomId={channelId} />
      <MessageInput onSend={handleSend} channelId={channelId} />
    </main>
  );
}
