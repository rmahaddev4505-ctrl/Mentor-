import React, { useState } from 'react';
import { SearchCode, X } from 'lucide-react';

const SAMPLE_BUGGY_C = `#include <stdio.h>

void main() {
    int n, *arr;
    printf("Enter n: ")
    scanf("%d", n);
    arr = malloc(n * sizeof(int));
    if (n = 5) {
        printf("Got five!\\n");
    }
    for (int i = 0; i <= n; i++) {
        arr[i] = i * 2;
    }
}`;

interface CodeAnalyzerModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitCode: (code: string) => void;
}

export const CodeAnalyzerModal: React.FC<CodeAnalyzerModalProps> = ({
  open,
  onClose,
  onSubmitCode,
}) => {
  const [code, setCode] = useState(SAMPLE_BUGGY_C);

  if (!open) return null;

  const handleAnalyze = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    onSubmitCode(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analyzer-title"
    >
      <div className="w-full max-w-2xl bg-[#0E121A] border border-[#242B3D] rounded-md overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-5 py-3.5 border-b border-[#1E2433] flex items-center justify-between gap-3">
          <div>
            <h2 id="analyzer-title" className="font-semibold text-slate-100 text-sm">
              Analyze C Code
            </h2>
            <p className="text-xs text-slate-400">
              Checks missing semicolons, scanf addresses, memory leaks, unsafe functions, and loop bounds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded transition-colors"
            aria-label="Close analyzer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 flex-1 min-h-0 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>main.c</span>
            <button
              type="button"
              onClick={() => setCode(SAMPLE_BUGGY_C)}
              className="text-amber-400 hover:text-amber-300 transition-colors"
            >
              Load buggy example
            </button>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            placeholder="Paste your C program here..."
            className="flex-1 min-h-[240px] w-full bg-[#080A0F] border border-[#242B3D] focus:border-amber-500 rounded p-3.5 font-mono text-xs text-slate-100 leading-relaxed resize-none focus:outline-none"
          />
        </div>

        <div className="px-5 py-3 border-t border-[#1E2433] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white border border-[#242B3D] rounded transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={!code.trim()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 rounded transition-colors"
          >
            <SearchCode className="w-3.5 h-3.5" />
            <span>Roast My Code</span>
          </button>
        </div>
      </div>
    </div>
  );
};
