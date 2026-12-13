"use client";

import type { Conversation, PaginationMeta } from "@/types/conversation";
import type { User } from "@/types/auth";
import { ConversationItem } from "./ConversationItem";
import { Button } from "@/components/ui/Button";
import {
  LogOutIcon,
  PanelLeftIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  SpinnerIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons/Icons";

export type SidebarFilter = "all" | "favorites" | "archived";

interface SidebarProps {
  isMobileOpen: boolean;
  isDesktopOpen: boolean;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
  user: User;
  onLogout: () => void;
  conversations: Conversation[];
  pagination: PaginationMeta | null;
  activeConversationId: string | null;
  loadingList: boolean;
  loadingMore: boolean;
  filter: SidebarFilter;
  onFilterChange: (filter: SidebarFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => Promise<void>;
  onToggleFavorite: (id: string, nextValue: boolean) => Promise<void>;
  onToggleArchive: (id: string, nextValue: boolean) => Promise<void>;
  onRequestDelete: (conversation: Conversation) => void;
  onRequestClearAll: () => void;
  onLoadMore: () => void;
}

export function Sidebar({
  isMobileOpen,
  isDesktopOpen,
  onCloseMobile,
  onToggleDesktop,
  user,
  onLogout,
  conversations,
  pagination,
  activeConversationId,
  loadingList,
  loadingMore,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onToggleFavorite,
  onToggleArchive,
  onRequestDelete,
  onRequestClearAll,
  onLoadMore,
}: SidebarProps) {
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <>
      {/* Mobile backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-full flex-col border-r border-white/10 bg-[#0d1017] transition-all duration-200 ease-in-out lg:static lg:z-auto ${
          isMobileOpen ? "w-80 translate-x-0" : "w-80 -translate-x-full"
        } ${
          isDesktopOpen
            ? "lg:w-80 lg:translate-x-0"
            : "lg:w-0 lg:translate-x-0 lg:overflow-hidden lg:border-r-0"
        }`}
        aria-label="Conversation history sidebar"
      >
        {/* Top brand + toggle */}
        <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
              <SparklesIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                LocalMind AI
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                Private Workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDesktop}
            className="hidden rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:inline-flex cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* New Chat + Search + Filter tabs */}
        <div className="flex flex-col gap-3 border-b border-white/8 p-3.5">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="w-full justify-start"
          >
            <PlusIcon className="h-4 w-4" />
            <span>New Chat</span>
          </Button>

          {/* Search input */}
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-xl border border-white/10 bg-zinc-900/80 py-2 pl-9 pr-8 text-xs text-white placeholder-zinc-500 outline-none transition-colors focus:border-indigo-500/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter tabs */}
          <div className="grid grid-cols-3 rounded-xl bg-zinc-900/90 p-1 text-xs">
            {(
              [
                { id: "all", label: "All" },
                { id: "favorites", label: "Favorites" },
                { id: "archived", label: "Archived" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`rounded-lg py-1.5 font-medium transition-colors cursor-pointer ${
                  filter === tab.id
                    ? "bg-white/12 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* History list */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3">
          {loadingList ? (
            <div className="flex flex-col gap-2 px-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl bg-white/5"
                />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="px-3 py-10 text-center">
              <p className="text-xs font-medium text-zinc-400">
                {searchQuery.trim()
                  ? "No matching conversations"
                  : filter === "favorites"
                    ? "No favorite conversations yet"
                    : filter === "archived"
                      ? "No archived conversations"
                      : "No conversations yet"}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600">
                {filter === "all" && !searchQuery.trim()
                  ? "Start a new chat to begin."
                  : "Try switching tabs or clearing your search."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {conversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isActive={conversation.id === activeConversationId}
                  onSelect={(id) => {
                    onSelectConversation(id);
                    onCloseMobile();
                  }}
                  onRename={onRenameConversation}
                  onToggleFavorite={onToggleFavorite}
                  onToggleArchive={onToggleArchive}
                  onRequestDelete={onRequestDelete}
                />
              ))}

              {pagination?.hasNextPage && (
                <button
                  type="button"
                  onClick={onLoadMore}
                  disabled={loadingMore}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  {loadingMore ? (
                    <>
                      <SpinnerIcon className="h-3.5 w-3.5" />
                      <span>Loading more...</span>
                    </>
                  ) : (
                    <span>
                      Load more ({conversations.length} of {pagination.total})
                    </span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer: Clear history + User info + Logout */}
        <div className="border-t border-white/8 p-3">
          {conversations.length > 0 && filter === "all" && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="mb-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/8 py-1.5 text-xs text-zinc-400 transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-300 cursor-pointer"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span>Clear chat history</span>
            </button>
          )}

          <div className="flex items-center justify-between gap-2 rounded-xl bg-white/4 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600/30 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-500/40">
                {initials || "U"}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-zinc-400">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
            >
              <LogOutIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
