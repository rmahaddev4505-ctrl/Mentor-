import React, { useState } from 'react';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const InstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Hide only when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="flex items-center gap-1.5 border border-[#242B3D] bg-[#121620] hover:border-amber-500 text-slate-100 text-xs font-medium px-3 py-2 rounded transition-colors whitespace-nowrap shrink-0"
        title="Install C Mentor Sir on your phone"
      >
        <Download className="w-3.5 h-3.5 text-amber-400" />
        <span>Install</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md bg-[#0E121A] border border-[#242B3D] rounded-md p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-mono text-amber-400">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{isIOS ? 'iPhone / iPad Safari' : isAndroid ? 'Android Phone' : 'Install on Phone or Desktop'}</span>
                </div>
                <h2 id="install-guide-title" className="text-base font-semibold text-slate-100">
                  Install C Mentor Sir
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-100 rounded transition-colors"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                <p>
                  Open this page in <strong className="text-white">Safari</strong>, then follow two quick steps:
                </p>
                <ol className="list-decimal pl-5 space-y-2 text-slate-200">
                  <li>
                    Tap the <strong className="text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 text-amber-400" /></strong> button in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>, then tap <strong className="text-white">Add</strong>.
                  </li>
                </ol>
              </div>
            ) : isAndroid ? (
              <div className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                <p>
                  Open this link in <strong className="text-white">Chrome</strong> or <strong className="text-white">Edge</strong> on your Android phone:
                </p>
                <ol className="list-decimal pl-5 space-y-2 text-slate-200">
                  <li>Tap the browser menu button (<strong className="text-white">⋮</strong>) in the top corner.</li>
                  <li>Tap <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li>
                  <li>Confirm to pin <strong className="text-white">C Mentor</strong> as a standalone offline app.</li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                <div className="space-y-1">
                  <p className="text-xs font-mono text-amber-400">Android (Chrome / Edge)</p>
                  <p>Open the link on your phone, tap the menu (<strong className="text-white">⋮</strong>), then tap <strong className="text-white">Install app</strong>.</p>
                </div>
                <div className="space-y-1 pt-2 border-t border-[#1E2433]">
                  <p className="text-xs font-mono text-amber-400">iPhone / iPad (Safari)</p>
                  <p>Open the link in <strong className="text-white">Safari</strong>, tap <strong className="text-white">Share</strong>, then tap <strong className="text-white">Add to Home Screen</strong>.</p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1E2433]">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#242B3D] bg-[#121620] hover:border-amber-500 text-slate-100 rounded transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
