'use client';

import { useParams } from 'next/navigation';
import { ChannelSidebar } from '@/components/chat/ChannelSidebar';
import { ChatArea } from '@/components/chat/ChatArea';
import { MemberSidebar } from '@/components/chat/MemberSidebar';

export default function ChannelPage() {
  const { serverId, channelId } = useParams<{
    serverId: string;
    channelId: string;
  }>();

  return (
    <>
      <ChannelSidebar serverId={serverId} />
      <ChatArea channelId={channelId} serverId={serverId} />
      <MemberSidebar serverId={serverId} />
    </>
  );
}
