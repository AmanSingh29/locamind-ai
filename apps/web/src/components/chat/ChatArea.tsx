"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ConversationDetail, ConversationMessage } from "@/types/conversation";
import { MessageBubble } from "./MessageBubble";
import {
  CheckIcon,
  PanelLeftIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  SparklesIcon,
  SpinnerIcon,
  StarIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons/Icons";

const STARTER_PROMPTS = [
  "Explain how local LLM inference with Ollama works",
  "Write a clean TypeScript debounce helper with types",
  "Review REST API error handling best practices",
  "Help me brainstorm features for LocalMind AI",
];

interface ChatAreaProps {
  userName: string;
  isDesktopSidebarOpen: boolean;
  onOpenSidebar: () => void;
  activeConversation: ConversationDetail | null;
  messages: ConversationMessage[];
  loadingConversation: boolean;
  sending: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onNewChat: () => void;
  onSendMessage: (message: string) => Promise<void>;
  onRenameActive: (newTitle: string) => Promise<void>;
  onToggleFavoriteActive: () => Promise<void>;
  onRequestDeleteActive: () => void;
}

export function ChatArea({
  userName,
  isDesktopSidebarOpen,
  onOpenSidebar,
  activeConversation,
  messages,
  loadingConversation,
  sending,
  errorMessage,
  onDismissError,
  onNewChat,
  onSendMessage,
  onRenameActive,
  onToggleFavoriteActive,
  onRequestDeleteActive,
}: ChatAreaProps) {
  const [input, setInput] = useState("");
  const [renamingConvId, setRenamingConvId] = useState<string | null>(null);
  const [headerDraftTitle, setHeaderDraftTitle] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isRenamingHeader = Boolean(
    activeConversation && renamingConvId === activeConversation.id,
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending, activeConversation?.id]);

  async function handleSend(text?: string) {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    if (!text) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
    await onSendMessage(content);
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  async function saveHeaderRename() {
    const trimmed = headerDraftTitle.trim();
    if (!trimmed || trimmed === activeConversation?.title) {
      setRenamingConvId(null);
      return;
    }
    await onRenameActive(trimmed);
    setRenamingConvId(null);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#0a0c12]">
      {/* Header bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/8 bg-[#0c0f16]/85 px-3 backdrop-blur-md sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Sidebar toggle button: always visible on mobile, visible on desktop when sidebar is collapsed */}
          <button
            type="button"
            onClick={onOpenSidebar}
            className={`rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer ${
              isDesktopSidebarOpen ? "lg:hidden" : "inline-flex"
            }`}
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
          >
            <PanelLeftIcon className="h-5 w-5" />
          </button>

          {activeConversation ? (
            isRenamingHeader ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={headerDraftTitle}
                  onChange={(e) => setHeaderDraftTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void saveHeaderRename();
                    } else if (e.key === "Escape") {
                      setRenamingConvId(null);
                    }
                  }}
                  autoFocus
                  maxLength={200}
                  className="w-48 rounded-lg border border-indigo-500/50 bg-zinc-900 px-2.5 py-1 text-sm text-white outline-none sm:w-72"
                />
                <button
                  type="button"
                  onClick={() => void saveHeaderRename()}
                  className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-500/15 cursor-pointer"
                >
                  <CheckIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRenamingConvId(null)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-white sm:text-base">
                  {activeConversation.title}
                </h2>
                {activeConversation.model && (
                  <span className="hidden rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-zinc-400 sm:inline-block">
                    {activeConversation.model}
                  </span>
                )}
              </div>
            )
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white sm:text-base">
                New Chat
              </span>
            </div>
          )}
        </div>

        {/* Right header actions */}
        <div className="flex shrink-0 items-center gap-1">
          {activeConversation && !isRenamingHeader && (
            <>
              <button
                type="button"
                onClick={() => void onToggleFavoriteActive()}
                title={
                  activeConversation.isFavorite
                    ? "Remove from favorites"
                    : "Mark as favorite"
                }
                className={`rounded-lg p-2 transition-colors cursor-pointer ${
                  activeConversation.isFavorite
                    ? "text-amber-400 hover:bg-amber-500/15"
                    : "text-zinc-400 hover:bg-white/10 hover:text-amber-300"
                }`}
              >
                <StarIcon
                  filled={activeConversation.isFavorite}
                  className="h-4 w-4"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setHeaderDraftTitle(activeConversation.title);
                  setRenamingConvId(activeConversation.id);
                }}
                title="Rename conversation"
                className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <PencilIcon className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onRequestDeleteActive}
                title="Delete conversation"
                className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </>
          )}

          {!isDesktopSidebarOpen && (
            <button
              type="button"
              onClick={onNewChat}
              title="New Chat"
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          )}
        </div>
      </header>

      {/* Error banner */}
      {errorMessage && (
        <div className="mx-auto mt-3 flex w-full max-w-4xl items-center justify-between gap-3 px-4">
          <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="rounded-md p-1 text-red-300 hover:bg-red-500/20 cursor-pointer"
              aria-label="Dismiss error"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Message stream */}
      <section className="flex-1 overflow-y-auto px-3 py-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-5">
          {loadingConversation ? (
            <div className="flex flex-col gap-4 py-8">
              <div className="ml-auto h-16 w-2/3 animate-pulse rounded-2xl bg-indigo-600/20" />
              <div className="h-28 w-3/4 animate-pulse rounded-2xl bg-white/5" />
              <div className="ml-auto h-14 w-1/2 animate-pulse rounded-2xl bg-indigo-600/20" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <SparklesIcon className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Hello, {userName.split(" ")[0]}
              </h1>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                {activeConversation
                  ? "This conversation has no messages yet. Send a message below to get started."
                  : "Ask anything below to start a new private conversation with LocalMind AI."}
              </p>

              <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleSend(prompt)}
                    className="rounded-xl border border-white/10 bg-[#12151f] px-4 py-3 text-left text-xs leading-5 text-zinc-300 transition-all hover:border-indigo-500/40 hover:bg-[#171b28] hover:text-white disabled:opacity-50 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                userName={userName}
              />
            ))
          )}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30 sm:flex">
                <SparklesIcon className="h-4 w-4" />
              </div>
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/8 bg-[#151924] px-4 py-3 text-sm text-zinc-400">
                <SpinnerIcon className="h-4 w-4 text-indigo-400" />
                <span>LocalMind is thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </section>

      {/* Composer footer */}
      <footer className="shrink-0 px-3 pb-4 pt-2 sm:px-6 sm:pb-6">
        <div className="mx-auto w-full max-w-4xl">
          <div className="flex items-end gap-2 rounded-2xl border border-white/12 bg-[#131722] p-2.5 shadow-lg transition-colors focus-within:border-indigo-500/60">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 180)}px`;
              }}
              onKeyDown={handleTextareaKeyDown}
              placeholder="Message LocalMind AI..."
              rows={1}
              disabled={sending || loadingConversation}
              className="max-h-44 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 text-white placeholder-zinc-500 outline-none disabled:opacity-60"
            />

            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={sending || loadingConversation || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {sending ? (
                <SpinnerIcon className="h-4 w-4" />
              ) : (
                <SendIcon className="h-4 w-4" />
              )}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-zinc-500">
            Press Enter to send · Shift + Enter for new line · Powered by Ollama
          </p>
        </div>
      </footer>
    </div>
  );
}
