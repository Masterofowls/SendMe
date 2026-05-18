'use client';

import { useChatStore } from '@/lib/store';

/**
 * Animated typing indicator shown below the message input.
 * Renders nothing when nobody is typing.
 */
export function TypingIndicator({
  roomId,
}: {
  roomId: string | undefined;
}) {
  const typingUsers = useChatStore((s) =>
    roomId ? (s.typingUsers[roomId] ?? []) : [],
  );

  if (typingUsers.length === 0) return null;

  let label: string;
  if (typingUsers.length === 1) {
    label = `${typingUsers[0].userName} is typing`;
  } else if (typingUsers.length === 2) {
    label = `${typingUsers[0].userName} and ${typingUsers[1].userName} are typing`;
  } else {
    label = 'Several people are typing';
  }

  return (
    <div className='flex h-5 items-center gap-1.5 px-4 pb-1 text-xs text-[#949ba4]'>
      <span className='flex items-end gap-[2px]'>
        <span className='h-1 w-1 animate-bounce rounded-full bg-[#949ba4] [animation-delay:0ms]' />
        <span className='h-1 w-1 animate-bounce rounded-full bg-[#949ba4] [animation-delay:150ms]' />
        <span className='h-1 w-1 animate-bounce rounded-full bg-[#949ba4] [animation-delay:300ms]' />
      </span>
      <span>{label}…</span>
    </div>
  );
}
