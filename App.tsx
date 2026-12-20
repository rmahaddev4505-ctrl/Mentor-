import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coffee, Code2, Send, Share2, Trash2 } from 'lucide-react';
import type { Message } from './types';
import {
  INITIAL_GREETING,
  SIR_QUOTES,
  SUGGESTION_PROMPTS,
  replyAsSir,
} from './lib/cMentorEngine';
import { createId } from './lib/utils';
import { ChatMessage } from './components/ChatMessage';
import { CodeAnalyzerModal } from './components/CodeAnalyzerModal';
import { InstallButton } from './components/InstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY = 'c_mentor_sir_history_v1';

function createGreeting(): Message {
  return {
    id: createId('sir'),
    role: 'model',
    content: INITIAL_GREETING,
    timestamp: Date.now(),
    tag: 'Telangana Edition',
  };
}

function loadSavedMessages(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createGreeting()];
    const parsed = JSON.parse(raw) as Message[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createGreeting()];
  } catch {
    return [createGreeting()];
  }
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(loadSavedMessages);
  const [input, setInput] = useState('');
  const [isCreatorMode, setIsCreatorMode] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(() => loadSavedMessages().length <= 1);
  const [analyzerOpen, setAnalyzerOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-80)));
    } catch {
      // storage quota unavailable
    }
  }, [messages]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 40);
  }, []);

  const handleSend = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      setShowSuggestions(false);
      setConfirmClear(false);

      const userMsg: Message = {
        id: createId('usr'),
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };

      const lower = text.toLowerCase();
      const nextCreator =
        lower === '//creator_mode_on'
          ? true
          : lower === '//creator_mode_off'
            ? false
            : isCreatorMode;
      setIsCreatorMode(nextCreator);

      const reply = replyAsSir(text, nextCreator);
      const sirMsg: Message = {
        id: createId('sir'),
        role: 'model',
        content: reply.content,
        timestamp: Date.now(),
        tag: reply.tag,
      };

      setMessages((prev) => [...prev, userMsg, sirMsg]);
      setInput('');
      scrollToBottom();
    },
    [isCreatorMode, scrollToBottom],
  );

  const handleAnalyzeCode = useCallback(
    (code: string) => {
      handleSend(`\`\`\`c\n${code}\n\`\`\``);
    },
    [handleSend],
  );

  const handleRandomQuote = () => {
    setShowSuggestions(false);
    const quote = SIR_QUOTES[quoteIdx % SIR_QUOTES.length];
    setQuoteIdx((n) => n + 1);
    setMessages((prev) => [
      ...prev,
      {
        id: createId('sir'),
        role: 'model',
        content: quote,
        timestamp: Date.now(),
        tag: 'Irani Chai Wisdom',
      },
    ]);
    scrollToBottom();
  };

  const handleClear = () => {
    setMessages([createGreeting()]);
    setShowSuggestions(true);
    setConfirmClear(false);
    setIsCreatorMode(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'C Mentor Sir',
          text: 'Get roasted into learning C properly by C Mentor Sir!',
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 1800);
      }
    } catch {
      // share cancelled or unavailable
    }
  };

  return (
    <div className="h-dvh flex flex-col bg-[#080A0F] text-slate-100 overflow-hidden">
      {/* Top 3-zone header */}
      <header className="h-14 border-b border-[#1E2433] bg-[#0B0E14] px-4 sm:px-6 flex items-center justify-between gap-6 shrink-0">
        <span className="font-mono font-bold text-base text-amber-400 tracking-tight whitespace-nowrap shrink-0">
          C Mentor Sir
        </span>

        <nav className="hidden sm:flex items-center gap-6 text-xs font-mono text-slate-400">
          <button
            type="button"
            onClick={() => handleSend('Explain pointers vs double pointers')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Pointers
          </button>
          <button
            type="button"
            onClick={() => handleSend('Matrix multiplication in C')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Matrices
          </button>
          <button
            type="button"
            onClick={() => handleSend('How to avoid memory leaks with malloc')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Memory
          </button>
          <button
            type="button"
            onClick={() => handleSend('Why do I get a segmentation fault?')}
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Debugging
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <InstallButton />
          <button
            type="button"
            onClick={() => setAnalyzerOpen(true)}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold px-3.5 py-2 rounded transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Analyze C</span>
          </button>
        </div>
      </header>

      <OfflineIndicator />

      {/* Scrollable conversation */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} onAnalyzeCode={handleAnalyzeCode} />
          ))}
          <div ref={endRef} />
        </div>
      </main>

      {/* Composer */}
      <footer className="border-t border-[#1E2433] bg-[#0B0E14] px-4 sm:px-6 py-3.5 shrink-0">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {showSuggestions && (
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTION_PROMPTS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleSend(chip)}
                  className="text-xs font-mono text-slate-300 bg-[#121620] hover:bg-[#191F2E] border border-[#242B3D] hover:border-amber-500/60 px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-end gap-2 bg-[#080A0F] border border-[#242B3D] focus-within:border-amber-500 rounded-md p-2 transition-colors"
          >
            <button
              type="button"
              onClick={handleRandomQuote}
              className="p-2 text-amber-400 hover:bg-amber-500/10 rounded transition-colors shrink-0"
              title="Random Telangana sarcasm quote"
              aria-label="Random quote from Sir"
            >
              <Coffee className="w-4 h-4" />
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(input);
                }
              }}
              placeholder="Ask your C doubt or paste C code..."
              rows={1}
              className="flex-1 bg-transparent text-[15px] text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none py-1.5 max-h-32"
            />

            <button
              type="submit"
              disabled={!input.trim()}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold px-4 py-2 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <span>Ask Sir</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
            <span>
              {isCreatorMode ? 'Creator Mode · Polite responses' : 'Telangana Telugu tone · English dominant · C only'}
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => void handleShare()}
                className="flex items-center gap-1 hover:text-slate-200 transition-colors"
              >
                <Share2 className="w-3 h-3" />
                <span>{copiedNotice ? 'Copied link' : 'Share'}</span>
              </button>
              {confirmClear ? (
                <span className="flex items-center gap-2 text-amber-400">
                  <span>Clear chat?</span>
                  <button type="button" onClick={handleClear} className="underline font-semibold">
                    Yes
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="text-slate-400 hover:text-slate-200">
                    No
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      <CodeAnalyzerModal
        open={analyzerOpen}
        onClose={() => setAnalyzerOpen(false)}
        onSubmitCode={handleAnalyzeCode}
      />
    </div>
  );
};

export default App;
