import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { useAuth } from './AuthContext';
import { api, API_BASE_URL } from '@/lib/api';
import type { ApiResponse, NotificationDto, PagedResponse } from '@/types/api';

export interface LiveEventPayload {
  eventType?: string;
  ticketId?: string;
  complaintId?: string;
  summary?: string;
  status?: string;
  timestamp?: string;
}

interface WebSocketContextValue {
  connected: boolean;
  unreadCount: number;
  notifications: NotificationDto[];
  lastEventTimestamp: number;
  refreshNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  toastMessage: { title: string; body: string } | null;
  dismissToast: () => void;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

function resolveWsUrl(): string {
  if (API_BASE_URL) {
    const httpUrl = new URL(API_BASE_URL);
    httpUrl.protocol = httpUrl.protocol === 'https:' ? 'wss:' : 'ws:';
    httpUrl.pathname = '/ws';
    return httpUrl.toString();
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, accessToken } = useAuth();
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [lastEventTimestamp, setLastEventTimestamp] = useState(Date.now());
  const [toastMessage, setToastMessage] = useState<{ title: string; body: string } | null>(null);
  const clientRef = useRef<Client | null>(null);

  const refreshNotifications = useCallback(async () => {
    if (!accessToken || !user || user.mustChangePassword) return;
    try {
      const [listRes, countRes] = await Promise.all([
        api.get<ApiResponse<PagedResponse<NotificationDto>>>('/api/notifications?page=0&size=15'),
        api.get<ApiResponse<{ unreadCount: number }>>('/api/notifications/unread-count'),
      ]);
      setNotifications(listRes.data.data.items);
      setUnreadCount(countRes.data.data.unreadCount);
    } catch {
      // ignore transient error
    }
  }, [accessToken, user]);

  useEffect(() => {
    if (!accessToken || !user || user.mustChangePassword) {
      setConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    void refreshNotifications();

    const client = new Client({
      brokerURL: resolveWsUrl(),
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
      },
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true);
        client.subscribe('/user/queue/notifications', (frame) => {
          try {
            const notif = JSON.parse(frame.body) as NotificationDto;
            setNotifications((prev) => [notif, ...prev.slice(0, 14)]);
            setUnreadCount((c) => c + 1);
            setLastEventTimestamp(Date.now());
            setToastMessage({ title: notif.title, body: notif.message });
          } catch {
            // ignore parse error
          }
        });

        client.subscribe('/user/queue/tickets', () => {
          setLastEventTimestamp(Date.now());
        });

        if (user.role === 'ADMIN') {
          client.subscribe('/topic/admin/complaints', (frame) => {
            try {
              const evt = JSON.parse(frame.body) as LiveEventPayload;
              setLastEventTimestamp(Date.now());
              if (evt.ticketId) {
                setToastMessage({
                  title: `Live Ticket Update: ${evt.ticketId}`,
                  body: evt.summary || 'Complaint activity updated.',
                });
              }
            } catch {
              setLastEventTimestamp(Date.now());
            }
          });
        }
      },
      onDisconnect: () => setConnected(false),
      onWebSocketError: () => setConnected(false),
    });

    client.activate();
    clientRef.current = client;

    // Fallback polling for resilient updates if WS proxy drops
    const poll = window.setInterval(() => {
      void refreshNotifications();
    }, 30000);

    return () => {
      window.clearInterval(poll);
      void client.deactivate();
      clientRef.current = null;
      setConnected(false);
    };
  }, [accessToken, user, refreshNotifications]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 6000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const markRead = useCallback(async (id: string) => {
    await api.patch(`/api/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await api.post('/api/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  return (
    <WebSocketContext.Provider
      value={{
        connected,
        unreadCount,
        notifications,
        lastEventTimestamp,
        refreshNotifications,
        markRead,
        markAllRead,
        toastMessage,
        dismissToast: () => setToastMessage(null),
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export function useWebSocket(): WebSocketContextValue {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error('useWebSocket must be used inside WebSocketProvider');
  return ctx;
}
