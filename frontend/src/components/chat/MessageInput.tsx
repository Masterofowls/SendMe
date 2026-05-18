'use client';

import { useRef, useState, useCallback, KeyboardEvent } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Smile, Paperclip, Send } from 'lucide-react';
import { useChatStore } from '@/lib/store';
import { getSocket } from '@/lib/socket';
import { cn } from '@/lib/utils';

export function MessageInput({
  onSend,
  channelId,
  placeholder,
}: {
  onSend: (content: string) => void;
  channelId: string;
  placeholder?: string;
}) {
  const [value, setValue] = useState('');
  const { channels, activeServerId } = useChatStore();
  const channelName =
    (activeServerId ? channels[activeServerId] ?? [] : []).find(
      (c) => c.id === channelId,
    )?.name ?? 'channel';
  const typingRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const emitTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing:start', { channelId });
    if (typingRef.current) clearTimeout(typingRef.current);
    typingRef.current = setTimeout(() => {
      socket.emit('typing:stop', { channelId });
    }, 2000);
  }, [channelId]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    if (e.target.value.trim()) emitTyping();
  };

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className='px-4 pb-4'>
      <div className='flex items-end gap-2 rounded-lg bg-[#383a40] px-4 py-2'>
        {/* Attach */}
        <Button variant='ghost' size='icon' className='h-8 w-8 shrink-0 text-[#80848e] hover:text-white'>
          <Paperclip className='h-5 w-5' />
        </Button>

        <Textarea
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={`Message #${channelName}`}
          rows={1}
          className={cn(
            'min-h-[36px] flex-1 resize-none border-0 bg-transparent p-0',
            'text-[#dbdee1] placeholder:text-[#6d6f78] focus-visible:ring-0',
          )}
        />

        {/* Emoji */}
        <Button variant='ghost' size='icon' className='h-8 w-8 shrink-0 text-[#80848e] hover:text-yellow-400'>
          <Smile className='h-5 w-5' />
        </Button>

        {/* Send */}
        <Button
          onClick={handleSubmit}
          size='icon'
          disabled={!value.trim()}
          className='h-8 w-8 shrink-0 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-30'
        >
          <Send className='h-4 w-4' />
        </Button>
      </div>
    </div>
  );
}
