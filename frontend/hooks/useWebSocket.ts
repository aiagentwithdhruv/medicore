"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { WS_EVENTS } from "@/lib/constants";

type WsMessageType = typeof WS_EVENTS[keyof typeof WS_EVENTS];

interface WsMessage {
  type: WsMessageType;
  data: unknown;
}

type MessageHandler = (data: unknown) => void;

interface UseWebSocketOptions {
  autoConnect?: boolean;
  reconnectDelay?: number;
  maxReconnectAttempts?: number;
}

interface WebSocketState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  reconnectAttempt: number;
}

export function useWebSocket(
  path: string,
  options: UseWebSocketOptions = {}
) {
  const { autoConnect = true, reconnectDelay = 3000, maxReconnectAttempts = 5 } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Map<string, Set<MessageHandler>>>(new Map());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    reconnectAttempt: 0,
  });

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8000";
    const token = typeof window !== "undefined"
      ? localStorage.getItem("medicore_access_token")
      : null;

    const url = `${wsUrl}${path}${token ? `?token=${token}` : ""}`;

    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setState({ isConnected: true, isConnecting: false, error: null, reconnectAttempt: 0 });
      };

      ws.onmessage = (event: MessageEvent) => {
        try {
          const message = JSON.parse(event.data as string) as WsMessage;
          const handlers = handlersRef.current.get(message.type);
          handlers?.forEach((handler) => handler(message.data));
        } catch {
          // Ignore malformed messages
        }
      };

      ws.onclose = (event) => {
        setState((prev) => ({
          ...prev,
          isConnected: false,
          isConnecting: false,
        }));

        if (!event.wasClean && state.reconnectAttempt < maxReconnectAttempts) {
          reconnectTimerRef.current = setTimeout(() => {
            setState((prev) => ({
              ...prev,
              reconnectAttempt: prev.reconnectAttempt + 1,
            }));
            connect();
          }, reconnectDelay);
        }
      };

      ws.onerror = () => {
        setState((prev) => ({
          ...prev,
          isConnecting: false,
          error: "WebSocket connection failed",
        }));
      };
    } catch {
      setState((prev) => ({
        ...prev,
        isConnecting: false,
        error: "Failed to create WebSocket connection",
      }));
    }
  }, [path, reconnectDelay, maxReconnectAttempts, state.reconnectAttempt]);

  const disconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close(1000, "Client disconnected");
      wsRef.current = null;
    }
    setState({ isConnected: false, isConnecting: false, error: null, reconnectAttempt: 0 });
  }, []);

  const on = useCallback((event: string, handler: MessageHandler) => {
    if (!handlersRef.current.has(event)) {
      handlersRef.current.set(event, new Set());
    }
    handlersRef.current.get(event)!.add(handler);

    return () => {
      handlersRef.current.get(event)?.delete(handler);
    };
  }, []);

  const send = useCallback((type: string, data: unknown) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, data }));
    }
  }, []);

  useEffect(() => {
    if (autoConnect) {
      connect();
    }
    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    on,
    send,
  };
}
