'use client';

import { useParams } from 'next/navigation';
import { DmArea } from '@/components/chat/DmArea';

export default function DmPage() {
  const { userId } = useParams<{ userId: string }>();
  return <DmArea userId={userId} />;
}
