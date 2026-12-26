import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  language?: 'en' | 'ur';
  variant?: 'topbar' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language = 'en',
  variant = 'topbar',
}) => {
  const { canInstall, hasNativePrompt, isIos, isInstalled, promptInstall } =
    usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);
  const isUrdu = language === 'ur';

  if (isInstalled || !canInstall) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      await promptInstall();
    } else if (isIos) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      {variant === 'topbar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-[11px] font-extrabold transition-colors whitespace-nowrap shadow-xs"
        >
          <Download className="w-3 h-3 shrink-0" />
          <span>{isUrdu ? 'ایپ انسٹال کریں' : 'Install App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-white/10 hover:bg-white/20 text-[#f6c431] border border-[#f6c431]/50 text-xs font-extrabold transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>
            {isUrdu
              ? 'موبائل ہوم اسکرین پر شامل کریں'
              : 'Add App to Home Screen'}
          </span>
        </button>
      )}

      {showIosGuide ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Karar Matab to Home Screen"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white text-[#101f16] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#dce6de] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#054223] font-extrabold text-sm">
                <Smartphone className="w-4 h-4" />
                <span>
                  {isUrdu
                    ? 'آئی فون پر ایپ انسٹال کریں'
                    : 'Install Karar Matab App'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-[#707971] hover:text-[#101f16]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#404942] leading-relaxed">
              {isUrdu ? (
                <>
                  اپنی ہوم اسکرین پر قرار مطب شامل کرنے کے لیے نیچے{' '}
                  <strong>Share</strong> آئیکن پر ٹیپ کریں اور{' '}
                  <strong>&ldquo;Add to Home Screen&rdquo;</strong> منتخب کریں۔
                </>
              ) : (
                <>
                  Tap the <Share className="w-3.5 h-3.5 inline mx-0.5 text-[#054223]" />{' '}
                  <strong>Share</strong> button in Safari and choose{' '}
                  <strong>&ldquo;Add to Home Screen&rdquo;</strong> to open Karar Matab like a native app.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full py-2 rounded-lg bg-[#054223] text-white text-xs font-bold"
            >
              {isUrdu ? 'سمجھ گیا' : 'Got It'}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};
