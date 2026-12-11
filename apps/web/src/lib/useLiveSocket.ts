"use client";

import { useEffect, useRef, useState } from "react";

import { LIVE_WS_URL } from "./config";
import { parseLiveMessage, reconnectDelayMs } from "./liveSocket";

export type LiveConnection = {
  status: "connecting" | "open" | "closed";
  apiVersion: string | null;
  protocol: number | null;
  lastMessageAt: Date | null;
  reconnectAttempt: number;
};

const INITIAL: LiveConnection = {
  status: "connecting",
  apiVersion: null,
  protocol: null,
  lastMessageAt: null,
  reconnectAttempt: 0,
};

/** Maintains one /ws/live connection with automatic, backed-off reconnects. */
export function useLiveSocket(url: string = LIVE_WS_URL): LiveConnection {
  const [conn, setConn] = useState<LiveConnection>(INITIAL);
  const attempt = useRef(0);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let timer: number | undefined;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      setConn((c) => ({ ...c, status: "connecting", reconnectAttempt: attempt.current }));
      socket = new WebSocket(url);

      socket.onopen = () => {
        attempt.current = 0;
        setConn((c) => ({ ...c, status: "open", reconnectAttempt: 0 }));
      };

      socket.onmessage = (event: MessageEvent) => {
        const msg = parseLiveMessage(event.data);
        if (!msg) return;
        setConn((c) => ({
          ...c,
          lastMessageAt: new Date(),
          ...(msg.type === "hello" ? { apiVersion: msg.api_version, protocol: msg.protocol } : {}),
        }));
      };

      socket.onclose = () => {
        if (disposed) return;
        setConn((c) => ({ ...c, status: "closed" }));
        timer = window.setTimeout(connect, reconnectDelayMs(attempt.current));
        attempt.current += 1;
      };
    };

    connect();
    return () => {
      disposed = true;
      window.clearTimeout(timer);
      socket?.close();
    };
  }, [url]);

  return conn;
}
