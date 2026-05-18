'use client';

import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';
import { useChatStore } from '@/lib/store';

/**
 * Registers socket presence event listeners for the entire chat session.
 * Call once inside ChatLayout after the socket is connected.
 */
export function usePresence() {
  const setOnlineUsers = useChatStore((s) => s.setOnlineUsers);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onOnline = ({ userId }: { userId: string }) => {
      const current = useChatStore.getState().onlineUserIds;
      setOnlineUsers([...current, userId]);
    };

    const onOffline = ({ userId }: { userId: string }) => {
      const current = useChatStore.getState().onlineUserIds;
      setOnlineUsers([...current].filter((id) => id !== userId));
    };

    const onList = ({ userIds }: { userIds: string[] }) => {
      setOnlineUsers(userIds);
    };

    socket.on('presence:online', onOnline);
    socket.on('presence:offline', onOffline);
    socket.on('presence:list', onList);
    socket.on('presence:set', onList);

    // Request current presence snapshot
    socket.emit('presence:get');

    return () => {
      socket.off('presence:online', onOnline);
      socket.off('presence:offline', onOffline);
      socket.off('presence:list', onList);
      socket.off('presence:set', onList);
    };
  }, [setOnlineUsers]);
}
