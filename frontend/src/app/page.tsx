'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';

export default function RootPage() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isPending) return;
    if (session) {
      router.replace('/chat');
    } else {
      router.replace('/login');
    }
  }, [session, isPending, router]);

  return (
    <div className='flex min-h-screen items-center justify-center bg-[#313338]'>
      <div className='h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent' />
    </div>
  );
}
