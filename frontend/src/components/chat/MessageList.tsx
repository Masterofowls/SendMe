'use client';

import { useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageItem } from './MessageItem';
import { useChatStore } from '@/lib/store';
import type { Message } from '@/lib/store';

export function MessageList({
  messages,
  channelId,
}: {
  messages: Message[];
  channelId: string;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const { isLoadingMessages } = useChatStore();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (isLoadingMessages) {
    return (
      <div className='flex flex-1 flex-col gap-4 px-4 py-4 overflow-hidden'>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className='flex gap-3 animate-pulse'>
            <div className='h-10 w-10 rounded-full bg-[#35363c] shrink-0' />
            <div className='flex flex-col gap-2 flex-1'>
              <div className='h-3 w-24 rounded bg-[#35363c]' />
              <div className='h-4 w-3/4 rounded bg-[#35363c]' />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const visible = messages.filter((m) => !m.deletedAt);

  return (
    <ScrollArea className='flex-1 px-4 py-4'>
      {visible.length === 0 && (
        <div className='flex flex-col items-center justify-center h-full gap-2 text-[#80848e]'>
          <span className='text-4xl'>👋</span>
          <p className='text-lg font-semibold text-white'>Welcome!</p>
          <p className='text-sm'>Start the conversation.</p>
        </div>
      )}
      {visible.map((msg, idx) => (
        <MessageItem
          key={msg.id}
          message={msg}
          compact={
            idx > 0 &&
            visible[idx - 1].authorId === msg.authorId &&
            new Date(msg.createdAt).getTime() -
              new Date(visible[idx - 1].createdAt).getTime() <
              5 * 60 * 1000
          }
        />
      ))}
      <div ref={bottomRef} />
    </ScrollArea>
  );
}
