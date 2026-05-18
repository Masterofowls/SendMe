'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useChatStore } from '@/lib/store';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Hash, Volume2, Megaphone, ChevronDown, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Channel, Server } from '@/lib/store';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

const channelIcons: Record<string, React.ReactNode> = {
  text: <Hash className='mr-1.5 h-4 w-4 shrink-0 text-[#80848e]' />,
  voice: <Volume2 className='mr-1.5 h-4 w-4 shrink-0 text-[#80848e]' />,
  announcement: <Megaphone className='mr-1.5 h-4 w-4 shrink-0 text-[#80848e]' />,
};

export function ChannelSidebar({ serverId }: { serverId: string }) {
  const pathname = usePathname();
  const { channels, setChannels, servers } = useChatStore();
  const serverChannels = channels[serverId] ?? [];
  const server = servers.find((s) => s.id === serverId);

  useEffect(() => {
    if (!serverId) return;
    fetch(`${API}/channels/server/${serverId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data: Channel[]) => setChannels(serverId, Array.isArray(data) ? data : []))
      .catch(() => setChannels(serverId, []));
  }, [serverId, setChannels]);

  const textChannels = serverChannels.filter((c) => c.type === 'text');
  const voiceChannels = serverChannels.filter((c) => c.type === 'voice');
  const announcements = serverChannels.filter((c) => c.type === 'announcement');

  return (
    <aside className='flex w-60 flex-col bg-[#2b2d31]'>
      {/* Server Header */}
      <div className='flex h-12 items-center justify-between border-b border-black/30 px-4 shadow-md'>
        <span className='truncate font-semibold text-white'>
          {server?.name ?? 'Loading...'}
        </span>
        <ChevronDown className='h-4 w-4 text-[#b5bac1]' />
      </div>

      <ScrollArea className='flex-1 px-2 py-2'>
        <ChannelGroup
          label='Text Channels'
          channels={announcements.concat(textChannels)}
          serverId={serverId}
          pathname={pathname}
        />
        {voiceChannels.length > 0 && (
          <ChannelGroup
            label='Voice Channels'
            channels={voiceChannels}
            serverId={serverId}
            pathname={pathname}
          />
        )}
      </ScrollArea>

      {/* User panel */}
      <UserPanel />
    </aside>
  );
}

function ChannelGroup({
  label,
  channels,
  serverId,
  pathname,
}: {
  label: string;
  channels: Channel[];
  serverId: string;
  pathname: string;
}) {
  return (
    <div className='mb-4'>
      <div className='mb-1 flex items-center justify-between px-2'>
        <span className='text-xs font-semibold uppercase tracking-wider text-[#80848e]'>
          {label}
        </span>
      </div>
      {channels.map((ch) => (
        <Link
          key={ch.id}
          href={`/chat/${serverId}/${ch.id}`}
          className={cn(
            'flex items-center rounded px-2 py-1.5 text-[#949ba4] hover:bg-[#35373c] hover:text-[#dbdee1]',
            pathname.includes(ch.id) && 'bg-[#35373c] text-[#dbdee1]',
          )}
        >
          {channelIcons[ch.type] ?? channelIcons.text}
          <span className='truncate text-sm'>{ch.name}</span>
        </Link>
      ))}
    </div>
  );
}

function UserPanel() {
  return (
    <div className='flex h-[52px] items-center gap-2 bg-[#232428] px-2'>
      <div className='h-8 w-8 rounded-full bg-indigo-500' />
      <div className='flex-1 min-w-0'>
        <div className='truncate text-sm font-medium text-white'>Me</div>
        <div className='truncate text-xs text-[#80848e]'>Online</div>
      </div>
      <Settings className='h-4 w-4 text-[#b5bac1] hover:text-white cursor-pointer' />
    </div>
  );
}
