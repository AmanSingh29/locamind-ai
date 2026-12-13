"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Conversation } from "@/types/conversation";
import {
  ArchiveIcon,
  CheckIcon,
  MessageSquareIcon,
  PencilIcon,
  StarIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons/Icons";

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: (id: string) => void;
  onRename: (id: string, newTitle: string) => Promise<void>;
  onToggleFavorite: (id: string, nextValue: boolean) => Promise<void>;
  onToggleArchive: (id: string, nextValue: boolean) => Promise<void>;
  onRequestDelete: (conversation: Conversation) => void;
}

export function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onRename,
  onToggleFavorite,
  onToggleArchive,
  onRequestDelete,
}: ConversationItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(conversation.title);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  async function saveRename() {
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === conversation.title) {
      setDraftTitle(conversation.title);
      setIsEditing(false);
      return;
    }

    setBusy(true);
    try {
      await onRename(conversation.id, trimmed);
      setIsEditing(false);
    } finally {
      setBusy(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void saveRename();
    } else if (e.key === "Escape") {
      setDraftTitle(conversation.title);
      setIsEditing(false);
    }
  }

  async function handleFavoriteClick() {
    if (busy) return;
    setBusy(true);
    try {
      await onToggleFavorite(conversation.id, !conversation.isFavorite);
    } finally {
      setBusy(false);
    }
  }

  async function handleArchiveClick() {
    if (busy) return;
    setBusy(true);
    try {
      await onToggleArchive(conversation.id, !conversation.isArchived);
    } finally {
      setBusy(false);
    }
  }

  const messageCount = conversation._count?.messages ?? 0;

  return (
    <div
      className={`group relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
        isActive
          ? "bg-indigo-600/15 text-white ring-1 ring-indigo-500/35"
          : "text-zinc-300 hover:bg-white/6 hover:text-white"
      }`}
    >
      {isEditing ? (
        <div className="flex w-full items-center gap-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={busy}
            maxLength={200}
            className="min-w-0 flex-1 rounded-lg border border-indigo-500/50 bg-zinc-950 px-2 py-1 text-xs text-white outline-none"
            aria-label="Edit conversation title"
          />
          <button
            type="button"
            onClick={() => void saveRename()}
            disabled={busy}
            className="rounded-md p-1 text-emerald-400 hover:bg-emerald-500/15 cursor-pointer"
            title="Save title"
          >
            <CheckIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftTitle(conversation.title);
              setIsEditing(false);
            }}
            disabled={busy}
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
            title="Cancel"
          >
            <XIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => onSelect(conversation.id)}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
          >
            <MessageSquareIcon
              className={`h-4 w-4 shrink-0 ${
                isActive ? "text-indigo-400" : "text-zinc-500"
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium leading-5">
                {conversation.title}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {messageCount} {messageCount === 1 ? "message" : "messages"}
              </p>
            </div>
          </button>

          {/* Action buttons */}
          <div
            className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
              conversation.isFavorite
                ? "opacity-100"
                : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            }`}
          >
            <button
              type="button"
              onClick={() => void handleFavoriteClick()}
              disabled={busy}
              title={
                conversation.isFavorite
                  ? "Remove from favorites"
                  : "Mark as favorite"
              }
              aria-label={
                conversation.isFavorite
                  ? "Remove from favorites"
                  : "Mark as favorite"
              }
              className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                conversation.isFavorite
                  ? "text-amber-400 hover:bg-amber-500/15"
                  : "text-zinc-400 hover:bg-white/10 hover:text-amber-300"
              }`}
            >
              <StarIcon
                filled={conversation.isFavorite}
                className="h-3.5 w-3.5"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftTitle(conversation.title);
                setIsEditing(true);
              }}
              disabled={busy}
              title="Rename title"
              aria-label="Rename conversation"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <PencilIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => void handleArchiveClick()}
              disabled={busy}
              title={conversation.isArchived ? "Unarchive" : "Archive"}
              aria-label={
                conversation.isArchived
                  ? "Unarchive conversation"
                  : "Archive conversation"
              }
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-indigo-300 cursor-pointer"
            >
              <ArchiveIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onRequestDelete(conversation)}
              disabled={busy}
              title="Delete conversation"
              aria-label="Delete conversation"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
