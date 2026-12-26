import React, { useEffect, useState } from 'react';
import { ResilientImage } from './ResilientImage';

interface SplashScreenProps {
  onFinished: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinished }) => {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1100);

    const doneTimer = window.setTimeout(() => {
      onFinished();
    }, 1500);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinished]);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#054223] text-white flex flex-col items-center justify-center transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-4 animate-km-fade">
        <div className="w-20 h-20 rounded-2xl bg-white/10 border border-[#f6c431]/40 p-3 flex items-center justify-center shadow-2xl">
          <ResilientImage
            src="/assets/aistudio/image_660cf042.png"
            alt="Karar Matab Logo"
            className="w-full h-full object-contain"
            fallbackLabel="KM"
          />
        </div>
        <div className="text-center">
          <h1 className="font-display-serif text-3xl sm:text-4xl font-extrabold tracking-tight">
            Karar <span className="text-[#f6c431]">Matab</span>
          </h1>
          <p className="font-display-serif italic text-xs sm:text-sm text-[#d6ebd9] tracking-wider mt-1">
            Pure Hikmat, Proven Relief
          </p>
        </div>
        <div className="w-32 h-1 bg-white/20 rounded-full overflow-hidden mt-3">
          <div className="h-full bg-[#f6c431] rounded-full animate-[pulse_0.8s_ease-in-out_infinite]" style={{ width: '65%' }} />
        </div>
      </div>
    </div>
  );
};
