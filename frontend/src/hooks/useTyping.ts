'use client';

import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';
import { useChatStore } from '@/lib/store';

interface TypingPayload {
  userId: string;
  userName: string;
  channelId?: string;
  conversationId?: string;
}

interface StopPayload {
  userId: string;
  channelId?: string;
  conversationId?: string;
}

/**
 * Registers typing:start / typing:stop socket listeners for a given room.
 * roomId is either a channelId or a conversationId.
 * Clears typing state for the room on unmount.
 */
export function useTyping(roomId: string | undefined) {
  const setTypingUsers = useChatStore((s) => s.setTypingUsers);

  useEffect(() => {
    if (!roomId) return;
    const socket = getSocket();
    if (!socket) return;

    const onStart = (payload: TypingPayload) => {
      const id = payload.channelId ?? payload.conversationId ?? '';
      if (id !== roomId) return;
      const current =
        useChatStore.getState().typingUsers[roomId] ?? [];
      if (current.find((u) => u.userId === payload.userId)) return;
      setTypingUsers(roomId, [
        ...current,
        { userId: payload.userId, userName: payload.userName },
      ]);
    };

    const onStop = (payload: StopPayload) => {
      const id = payload.channelId ?? payload.conversationId ?? '';
      if (id !== roomId) return;
      const current =
        useChatStore.getState().typingUsers[roomId] ?? [];
      setTypingUsers(
        roomId,
        current.filter((u) => u.userId !== payload.userId),
      );
    };

    socket.on('typing:start', onStart);
    socket.on('typing:stop', onStop);

    return () => {
      socket.off('typing:start', onStart);
      socket.off('typing:stop', onStop);
      // Clear stale typing indicators when leaving the room
      setTypingUsers(roomId, []);
    };
  }, [roomId, setTypingUsers]);
}
