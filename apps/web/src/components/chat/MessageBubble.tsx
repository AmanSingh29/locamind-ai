"use client";

import { useState } from "react";
import type { ConversationMessage } from "@/types/conversation";
import { CheckIcon, CopyIcon, SparklesIcon } from "@/components/icons/Icons";

interface MessageBubbleProps {
  message: ConversationMessage;
  userName?: string;
}

export function MessageBubble({ message, userName = "You" }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "USER";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in unsupported contexts
    }
  }

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`group flex w-full gap-3 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30 sm:flex">
          <SparklesIcon className="h-4 w-4" />
        </div>
      )}

      <div
        className={`relative max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[78%] sm:px-5 sm:py-3.5 ${
          isUser
            ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/15"
            : "border border-white/8 bg-[#151924] text-zinc-100"
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`text-[11px] font-semibold tracking-wide uppercase ${
                isUser ? "text-indigo-100" : "text-indigo-400"
              }`}
            >
              {isUser ? userName : "LocalMind AI"}
            </span>
            {!isUser && message.model && (
              <span className="rounded-md bg-white/6 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                {message.model}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] ${
                isUser ? "text-indigo-200/80" : "text-zinc-500"
              }`}
            >
              {formattedTime}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy()}
              title="Copy message"
              aria-label="Copy message"
              className={`rounded-md p-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer ${
                isUser
                  ? "text-indigo-100 hover:bg-white/15"
                  : "text-zinc-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {copied ? (
                <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <p className="whitespace-pre-wrap break-words text-sm leading-7">
          {message.content}
        </p>
      </div>
    </div>
  );
}
