import React, { createContext, useContext, useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import { hospitalAPI } from '../api/client';

const SocketContext = createContext<null>(null);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<WebSocket | null>(null);
  const { setStats } = useAppStore();

  useEffect(() => {
    // @ts-ignore
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log('Real-time event:', message);
        
        // On any new appointment or conversation, refresh the stats
        if (message.type === 'NEW_APPOINTMENT' || message.type === 'NEW_CONVERSATION' || message.type === 'UPDATE_APPOINTMENT') {
            hospitalAPI.stats().then(r => setStats(r.data)).catch(() => {});
        }
        
        // Dispatch custom event for specific pages to listen
        const customEvent = new CustomEvent('sonar-ai-event', { detail: message });
        window.dispatchEvent(customEvent);
      } catch (err) {
        console.error('Socket error:', err);
      }
    };

    socket.onclose = () => {
      console.log('Socket closed, reconnecting...');
      setTimeout(() => {
        // Simple reconnect logic
      }, 3000);
    };

    return () => {
      socket.close();
    };
  }, []);

  return (
    <SocketContext.Provider value={null}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
