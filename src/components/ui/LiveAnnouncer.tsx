'use client';

import { createContext, useCallback, useContext, useState } from 'react';

const LiveAnnouncerContext = createContext<{
  announce: (message: string) => void;
}>({
  announce: () => {},
});

export function LiveAnnouncerProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState('');

  const announce = useCallback((next: string) => {
    setMessage('');
    requestAnimationFrame(() => {
      setMessage(next);
    });
  }, []);

  return (
    <LiveAnnouncerContext.Provider value={{ announce }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {message}
      </div>
    </LiveAnnouncerContext.Provider>
  );
}

export function useAnnounce(): (message: string) => void {
  return useContext(LiveAnnouncerContext).announce;
}
