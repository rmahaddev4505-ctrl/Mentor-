import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Check, Copy, SearchCode } from 'lucide-react';
import type { Message } from '../types';
import { sanitizeHref } from '../lib/utils';

interface ChatMessageProps {
  message: Message;
  onAnalyzeCode: (code: string) => void;
}

const CodeBlock: React.FC<{
  className?: string;
  children?: React.ReactNode;
  onAnalyzeCode: (code: string) => void;
}> = ({ className, children, onAnalyzeCode }) => {
  const [copied, setCopied] = useState(false);
  const text = String(children ?? '').replace(/\n$/, '');
  const isInline = !className && !text.includes('\n');
  const lang = className?.replace('language-', '') ?? '';

  if (isInline) {
    return (
      <code className="font-mono text-[0.88em] text-amber-300 bg-[#141822] border border-[#242B3D] px-1.5 py-0.5 rounded">
        {text}
      </code>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="my-3 border border-[#242B3D] rounded-md bg-[#0B0E14] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[#1E2433] text-xs font-mono text-slate-400">
        <span>{lang || 'code'}</span>
        <div className="flex items-center gap-3">
          {(lang === 'c' || lang === '' || lang === 'cpp') && (
            <button
              type="button"
              onClick={() => onAnalyzeCode(text)}
              className="flex items-center gap-1 text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
            >
              <SearchCode className="w-3.5 h-3.5" />
              <span>Analyze</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            aria-label="Copy code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-100 tabular-nums">
        <code>{text}</code>
      </pre>
    </div>
  );
};

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, onAnalyzeCode }) => {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] bg-[#161B26] border border-[#2A3245] rounded-md px-4 py-3 text-[15px] text-slate-100 leading-relaxed whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2 pb-5 border-b border-[#1A202E]">
      <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
        <span className="text-amber-400 font-semibold">Sir</span>
        {message.tag && (
          <>
            <span aria-hidden="true">·</span>
            <span>{message.tag}</span>
          </>
        )}
      </div>

      <div className="text-[15px] leading-[1.65] text-slate-200 max-w-[74ch] space-y-2.5">
        <ReactMarkdown
          components={{
            p: ({ children }) => <p className="leading-[1.65] text-slate-200">{children}</p>,
            strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
            em: ({ children }) => <em className="italic text-amber-200/90">{children}</em>,
            ul: ({ children }) => <ul className="list-disc pl-5 space-y-1.5 text-slate-200">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal pl-5 space-y-1.5 text-slate-200">{children}</ol>,
            li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
            a: ({ href, children }) => {
              const safe = href ? sanitizeHref(href) : null;
              if (!safe) return <span>{children}</span>;
              return (
                <a
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 underline underline-offset-4 hover:text-amber-300"
                >
                  {children}
                </a>
              );
            },
            code: ({ className, children }) => (
              <CodeBlock className={className} onAnalyzeCode={onAnalyzeCode}>
                {children}
              </CodeBlock>
            ),
            pre: ({ children }) => <>{children}</>,
          }}
        >
          {message.content}
        </ReactMarkdown>
      </div>
    </div>
  );
};
