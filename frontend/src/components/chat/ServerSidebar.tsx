'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useChatStore } from '@/lib/store';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Hash, Plus, Compass, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Server } from '@/lib/store';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export function ServerSidebar() {
  const pathname = usePathname();
  const { servers, setServers } = useChatStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/servers`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data: Server[]) => setServers(Array.isArray(data) ? data : []))
      .catch(() => setServers([]))
      .finally(() => setLoading(false));
  }, [setServers]);

  return (
    <aside className='flex w-[72px] flex-col items-center gap-2 bg-[#1e1f22] py-3 overflow-y-auto scrollbar-hide'>
      {/* DM Button */}
      <Tooltip>
        <TooltipTrigger>
          <Link
            href='/chat/dm'
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-[24px] bg-[#313338] text-white',
              'transition-all hover:rounded-[16px] hover:bg-indigo-500',
              pathname.startsWith('/chat/dm') && 'rounded-[16px] bg-indigo-500',
            )}
          >
            <MessageSquare className='h-5 w-5' />
          </Link>
        </TooltipTrigger>
        <TooltipContent side='right'>Direct Messages</TooltipContent>
      </Tooltip>

      <Separator className='mx-auto w-8 bg-[#35363c]' />

      {/* Servers */}
      {loading && (
        <div className='h-12 w-12 animate-pulse rounded-[24px] bg-[#35363c]' />
      )}
      {servers.map((server) => (
        <ServerIcon key={server.id} server={server} active={pathname.includes(server.id)} />
      ))}

      <Separator className='mx-auto w-8 bg-[#35363c]' />

      {/* Add Server */}
      <Tooltip>
        <TooltipTrigger>
          <button className='flex h-12 w-12 items-center justify-center rounded-[24px] bg-[#313338] text-green-500 transition-all hover:rounded-[16px] hover:bg-green-500 hover:text-white'>
            <Plus className='h-5 w-5' />
          </button>
        </TooltipTrigger>
        <TooltipContent side='right'>Add a Server</TooltipContent>
      </Tooltip>

      {/* Discover */}
      <Tooltip>
        <TooltipTrigger>
          <button className='flex h-12 w-12 items-center justify-center rounded-[24px] bg-[#313338] text-green-500 transition-all hover:rounded-[16px] hover:bg-green-500 hover:text-white'>
            <Compass className='h-5 w-5' />
          </button>
        </TooltipTrigger>
        <TooltipContent side='right'>Discover Servers</TooltipContent>
      </Tooltip>
    </aside>
  );
}

function ServerIcon({ server, active }: { server: Server; active: boolean }) {
  const initials = server.name.slice(0, 2).toUpperCase();
  return (
    <Tooltip>
      <TooltipTrigger>
        <Link
          href={`/chat/${server.id}`}
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-[24px] bg-[#313338] text-white text-sm font-semibold',
            'transition-all hover:rounded-[16px] hover:bg-indigo-500',
            active && 'rounded-[16px] bg-indigo-500',
          )}
        >
          {server.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={server.icon} alt={server.name} className='h-12 w-12 rounded-[inherit] object-cover' />
          ) : (
            <span>{initials}</span>
          )}
        </Link>
      </TooltipTrigger>
      <TooltipContent side='right'>{server.name}</TooltipContent>
    </Tooltip>
  );
}
