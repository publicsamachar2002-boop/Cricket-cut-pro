import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const InstallAppButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInfo, setShowInfo] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInfo(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-white/15 bg-[#172030] hover:bg-[#1F2B40] text-slate-100 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>

      {showInfo && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowInfo(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-white/12 bg-[#111724] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white leading-tight">
                Install on Phone
              </h2>
              <button
                type="button"
                onClick={() => setShowInfo(false)}
                aria-label="Close"
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-300 leading-relaxed">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowInfo(false);
                  }}
                  className="w-full py-2.5 px-4 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install Directly Now
                </button>
              ) : isIOS ? (
                <p>
                  Safari mein <span className="text-white font-semibold">Share</span> button dabayein aur <span className="text-amber-300 font-semibold">Add to Home Screen</span> select karein.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <p>
                    <span className="text-white font-semibold">Direct Android Install:</span> Chrome menu (⋮) → <span className="text-amber-300 font-semibold">Install app</span> (works offline).
                  </p>
                  <div className="rounded-lg bg-[#0B0F17] border border-white/10 p-3 space-y-1 text-[11px] text-slate-300">
                    <p className="font-semibold text-white">Download .APK from GitHub:</p>
                    <p>1. Push updated code to GitHub</p>
                    <p>2. Open <span className="font-mono text-amber-300">Actions → Build Android APK</span></p>
                    <p>3. Download <span className="font-mono text-emerald-300">CreaseCut-Studio.apk</span> from <span className="text-white font-semibold">Releases</span></p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowInfo(false)}
                className="w-full py-2 px-3 rounded bg-[#182234] hover:bg-[#22304A] border border-white/10 text-slate-200 font-medium cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
