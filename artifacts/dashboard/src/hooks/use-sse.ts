import { useEffect, useRef } from "react";

export interface SseEvent {
  type: string;
  conversationId?: number;
  messageId?: number;
  sender?: string;
  content?: string;
  contactName?: string;
  contactPhone?: string;
  status?: string;
}

export function useSse(onEvent: (event: SseEvent) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    let es: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    function connect() {
      if (!active) return;
      es = new EventSource("/api/events", { withCredentials: true });

      es.onmessage = (e) => {
        try {
          const data: SseEvent = JSON.parse(e.data);
          if (data.type !== "connected") onEventRef.current(data);
        } catch {
          // ignore parse errors
        }
      };

      es.onerror = () => {
        es?.close();
        if (active) {
          retryTimeout = setTimeout(connect, 3000);
        }
      };
    }

    connect();

    return () => {
      active = false;
      if (retryTimeout) clearTimeout(retryTimeout);
      es?.close();
    };
  }, []);
}
