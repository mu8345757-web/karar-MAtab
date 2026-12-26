import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC<{ language?: 'en' | 'ur' }> = ({
  language = 'en',
}) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#054223] text-white px-4 py-2.5 text-xs font-bold shadow-lg border border-[#f6c431]/60"
    >
      <WifiOff className="w-4 h-4 text-[#f6c431] shrink-0" />
      <span>
        {language === 'ur'
          ? 'آف لائن موڈ — محفوظ کیٹلاگ دستیاب ہے'
          : 'Offline mode — cached herbal catalog available'}
      </span>
    </div>
  );
};
