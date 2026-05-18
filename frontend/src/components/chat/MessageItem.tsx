'use client';

import { useState } from 'react';
import { format } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { Message } from '@/lib/store';

export function MessageItem({
  message,
  compact,
}: {
  message: Message;
  compact: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const initials = (message.authorName ?? '?').slice(0, 2).toUpperCase();
  const timeStr = format(new Date(message.createdAt), 'p');
  const fullDate = format(new Date(message.createdAt), 'PPP p');

  return (
    <div
      className={cn(
        'group relative flex gap-3 rounded px-2 py-0.5 hover:bg-[#2e3035]',
        compact ? 'mt-0.5' : 'mt-4',
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Avatar column */}
      {compact ? (
        <div className='w-10 shrink-0 flex items-center justify-end'>
          {hovered && (
            <span className='text-[10px] text-[#6d6f78]'>{timeStr}</span>
          )}
        </div>
      ) : (
        <Avatar className='h-10 w-10 shrink-0'>
          <AvatarImage src={message.authorAvatar ?? undefined} />
          <AvatarFallback className='bg-indigo-700 text-white text-xs'>
            {initials}
          </AvatarFallback>
        </Avatar>
      )}

      {/* Content */}
      <div className='flex-1 min-w-0'>
        {!compact && (
          <div className='flex items-baseline gap-2 mb-0.5'>
            <span className='text-sm font-semibold text-white hover:underline cursor-pointer'>
              {message.authorName}
            </span>
            <span className='text-[10px] text-[#6d6f78]' title={fullDate}>
              {timeStr}
            </span>
          </div>
        )}

        {message.replyToId && (
          <div className='mb-1 text-xs text-[#80848e] border-l-2 border-[#4e5058] pl-2'>
            Replied to a message
          </div>
        )}

        <p className='text-sm text-[#dbdee1] whitespace-pre-wrap break-words'>
          {message.content}
        </p>

        {message.editedAt && (
          <span className='text-[10px] text-[#6d6f78]'> (edited)</span>
        )}

        {/* Attachments */}
        {message.attachments.length > 0 && (
          <div className='mt-2 flex flex-wrap gap-2'>
            {message.attachments.map((att) => (
              <a
                key={att.id}
                href={att.url}
                target='_blank'
                rel='noopener noreferrer'
                className='text-xs text-indigo-400 underline hover:text-indigo-300'
              >
                {att.fileName}
              </a>
            ))}
          </div>
        )}

        {/* Reactions */}
        {message.reactions.length > 0 && (
          <div className='mt-1.5 flex flex-wrap gap-1'>
            {message.reactions.map((r) => (
              <button
                key={r.emoji}
                className='flex items-center gap-1 rounded-full bg-[#383a40] px-2 py-0.5 text-xs text-white hover:bg-[#4e5058]'
              >
                <span>{r.emoji}</span>
                <span>{r.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
