'use client';

import { useEffect, useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useChatStore } from '@/lib/store';
import { Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

interface Member {
  id: string;
  name: string;
  avatar?: string | null;
  role: string;
}

export function MemberSidebar({ serverId }: { serverId: string }) {
  const [members, setMembers] = useState<Member[]>([]);
  const { onlineUserIds } = useChatStore();

  useEffect(() => {
    if (!serverId) return;
    fetch(`${API}/servers/${serverId}/members`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data: Member[]) => setMembers(Array.isArray(data) ? data : []))
      .catch(() => setMembers([]));
  }, [serverId]);

  const online = members.filter((m) => onlineUserIds.has(m.id));
  const offline = members.filter((m) => !onlineUserIds.has(m.id));

  return (
    <aside className='hidden lg:flex w-60 flex-col bg-[#2b2d31]'>
      <div className='flex h-12 items-center gap-2 border-b border-black/30 px-4'>
        <Users className='h-4 w-4 text-[#80848e]' />
        <span className='text-sm font-semibold text-[#b5bac1]'>Members</span>
      </div>

      <ScrollArea className='flex-1 px-2 py-2'>
        {online.length > 0 && (
          <MemberGroup label={`Online — ${online.length}`} members={online} online />
        )}
        {offline.length > 0 && (
          <MemberGroup label={`Offline — ${offline.length}`} members={offline} online={false} />
        )}
      </ScrollArea>
    </aside>
  );
}

function MemberGroup({
  label,
  members,
  online,
}: {
  label: string;
  members: Member[];
  online: boolean;
}) {
  return (
    <div className='mb-4'>
      <div className='mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-[#80848e]'>
        {label}
      </div>
      {members.map((m) => (
        <div
          key={m.id}
          className='flex items-center gap-2 rounded px-2 py-1 hover:bg-[#35373c] cursor-pointer'
        >
          <div className='relative'>
            <Avatar className='h-8 w-8'>
              <AvatarFallback className='bg-indigo-700 text-xs text-white'>
                {m.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span
              className={cn(
                'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#2b2d31]',
                online ? 'bg-green-500' : 'bg-[#747f8d]',
              )}
            />
          </div>
          <span
            className={cn(
              'truncate text-sm',
              online ? 'text-[#dbdee1]' : 'text-[#6d6f78]',
            )}
          >
            {m.name}
          </span>
        </div>
      ))}
    </div>
  );
}
