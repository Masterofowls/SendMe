'use client';

import { useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { useRouter } from 'next/navigation';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { ServerSidebar } from '@/components/chat/ServerSidebar';
import { usePresence } from '@/hooks/usePresence';

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  usePresence();

  useEffect(() => {
    if (!isPending && !session) {
      router.push('/');
    }
  }, [session, isPending, router]);

  useEffect(() => {
    if (session?.session?.token) {
      connectSocket(session.session.token);
    }
    return () => {
      disconnectSocket();
    };
  }, [session?.session?.token]);

  if (isPending) {
    return (
      <div className='flex h-screen items-center justify-center bg-[#313338]'>
        <div className='h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent' />
      </div>
    );
  }

  if (!session) return null;

  return (
    <div className='flex h-screen overflow-hidden bg-[#313338]'>
      <ServerSidebar />
      {children}
    </div>
  );
}
