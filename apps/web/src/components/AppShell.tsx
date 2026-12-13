"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ChatArea } from "@/components/chat/ChatArea";
import { Sidebar, type SidebarFilter } from "@/components/chat/Sidebar";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SparklesIcon, SpinnerIcon } from "@/components/icons/Icons";
import {
  clearConversationsApi,
  createConversationApi,
  deleteConversationApi,
  getConversationByIdApi,
  listConversationsApi,
  renameConversationApi,
  sendConversationMessageApi,
  toggleArchiveConversationApi,
  toggleFavoriteConversationApi,
} from "@/services/conversation.service";
import type { User } from "@/types/auth";
import type {
  Conversation,
  ConversationDetail,
  ConversationMessage,
  PaginationMeta,
} from "@/types/conversation";

const PAGE_LIMIT = 20;

interface ChatWorkspaceProps {
  user: User;
  onLogout: () => void;
}

function ChatWorkspace({ user, onLogout }: ChatWorkspaceProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [filter, setFilter] = useState<SidebarFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [activeConversation, setActiveConversation] =
    useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [keepFavoritesOnClear, setKeepFavoritesOnClear] = useState(true);
  const [clearing, setClearing] = useState(false);

  const latestFetchIdRef = useRef(0);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoadingList(true);
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch conversations on filter or debouncedSearch change
  useEffect(() => {
    const fetchId = ++latestFetchIdRef.current;
    let cancelled = false;

    listConversationsApi({
      page: 1,
      limit: PAGE_LIMIT,
      isFavorite: filter === "favorites" ? true : undefined,
      isArchived: filter === "archived" ? true : false,
      search: debouncedSearch || undefined,
    })
      .then((res) => {
        if (cancelled || fetchId !== latestFetchIdRef.current) return;
        setConversations(res.conversations);
        setPagination(res.pagination);
      })
      .catch((err: unknown) => {
        if (cancelled || fetchId !== latestFetchIdRef.current) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load chat history",
        );
      })
      .finally(() => {
        if (!cancelled && fetchId === latestFetchIdRef.current) {
          setLoadingList(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filter, debouncedSearch]);

  const loadMoreConversations = useCallback(async () => {
    if (!pagination?.hasNextPage || loadingMore) return;
    const nextPage = pagination.page + 1;
    const fetchId = ++latestFetchIdRef.current;
    setLoadingMore(true);

    try {
      const res = await listConversationsApi({
        page: nextPage,
        limit: PAGE_LIMIT,
        isFavorite: filter === "favorites" ? true : undefined,
        isArchived: filter === "archived" ? true : false,
        search: debouncedSearch || undefined,
      });

      if (fetchId !== latestFetchIdRef.current) return;
      setConversations((prev) => [...prev, ...res.conversations]);
      setPagination(res.pagination);
    } catch (err) {
      if (fetchId !== latestFetchIdRef.current) return;
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load more chats",
      );
    } finally {
      if (fetchId === latestFetchIdRef.current) {
        setLoadingMore(false);
      }
    }
  }, [pagination, loadingMore, filter, debouncedSearch]);

  function handleFilterChange(nextFilter: SidebarFilter) {
    if (nextFilter === filter) return;
    setLoadingList(true);
    setFilter(nextFilter);
  }

  async function handleSelectConversation(id: string) {
    if (activeConversation?.id === id && messages.length > 0) return;

    setErrorMessage(null);
    setLoadingConversation(true);
    try {
      const detail = await getConversationByIdApi(id);
      setActiveConversation(detail);
      setMessages(detail.messages ?? []);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to load conversation details",
      );
    } finally {
      setLoadingConversation(false);
    }
  }

  function handleNewChat() {
    setErrorMessage(null);
    setActiveConversation(null);
    setMessages([]);
  }

  async function handleSendMessage(content: string) {
    setErrorMessage(null);
    setSending(true);

    let targetConversationId = activeConversation?.id ?? null;
    const optimisticId = `temp-${Date.now()}`;
    const optimisticUserMsg: ConversationMessage = {
      id: optimisticId,
      role: "USER",
      content,
      conversationId: targetConversationId ?? "pending",
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      if (!targetConversationId) {
        const created = await createConversationApi();
        targetConversationId = created.id;
        setActiveConversation({ ...created, messages: [] });
        setConversations((prev) => [created, ...prev]);
      }

      const result = await sendConversationMessageApi(
        targetConversationId,
        content,
      );

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticId),
        result.userMessage,
        result.assistantMessage,
      ]);

      setActiveConversation((prev) => ({
        ...result.conversation,
        messages: [
          ...(prev?.messages.filter((m) => m.id !== optimisticId) ?? []),
          result.userMessage,
          result.assistantMessage,
        ],
      }));

      setConversations((prev) => {
        const without = prev.filter((c) => c.id !== result.conversation.id);
        return [result.conversation, ...without];
      });
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to generate AI response",
      );
    } finally {
      setSending(false);
    }
  }

  async function handleRenameConversation(id: string, newTitle: string) {
    setErrorMessage(null);
    try {
      const updated = await renameConversationApi(id, newTitle);
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updated } : c)),
      );
      setActiveConversation((prev) =>
        prev && prev.id === id ? { ...prev, title: updated.title } : prev,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to rename conversation",
      );
    }
  }

  async function handleToggleFavorite(id: string, nextValue: boolean) {
    setErrorMessage(null);
    try {
      const updated = await toggleFavoriteConversationApi(id, nextValue);
      setConversations((prev) => {
        if (filter === "favorites" && !updated.isFavorite) {
          return prev.filter((c) => c.id !== id);
        }
        return prev.map((c) => (c.id === id ? { ...c, ...updated } : c));
      });
      setActiveConversation((prev) =>
        prev && prev.id === id
          ? { ...prev, isFavorite: updated.isFavorite }
          : prev,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update favorite status",
      );
    }
  }

  async function handleToggleArchive(id: string, nextValue: boolean) {
    setErrorMessage(null);
    try {
      const updated = await toggleArchiveConversationApi(id, nextValue);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversation?.id === id) {
        setActiveConversation((prev) =>
          prev ? { ...prev, isArchived: updated.isArchived } : prev,
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update archive status",
      );
    }
  }

  async function confirmDeleteConversation() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMessage(null);
    try {
      await deleteConversationApi(deleteTarget.id);
      setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      if (activeConversation?.id === deleteTarget.id) {
        setActiveConversation(null);
        setMessages([]);
      }
      setDeleteTarget(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete conversation",
      );
    } finally {
      setDeleting(false);
    }
  }

  async function confirmClearConversations() {
    setClearing(true);
    setErrorMessage(null);
    try {
      await clearConversationsApi(keepFavoritesOnClear);
      if (
        activeConversation &&
        (!keepFavoritesOnClear || !activeConversation.isFavorite)
      ) {
        setActiveConversation(null);
        setMessages([]);
      }
      setClearModalOpen(false);
      setLoadingList(true);
      const res = await listConversationsApi({
        page: 1,
        limit: PAGE_LIMIT,
        isFavorite: filter === "favorites" ? true : undefined,
        isArchived: filter === "archived" ? true : false,
        search: debouncedSearch || undefined,
      });
      setConversations(res.conversations);
      setPagination(res.pagination);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to clear chat history",
      );
    } finally {
      setClearing(false);
      setLoadingList(false);
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a0c12] text-zinc-100">
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        isDesktopOpen={isDesktopSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
        user={user}
        onLogout={onLogout}
        conversations={conversations}
        pagination={pagination}
        activeConversationId={activeConversation?.id ?? null}
        loadingList={loadingList}
        loadingMore={loadingMore}
        filter={filter}
        onFilterChange={handleFilterChange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNewChat={handleNewChat}
        onSelectConversation={(id) => void handleSelectConversation(id)}
        onRenameConversation={handleRenameConversation}
        onToggleFavorite={handleToggleFavorite}
        onToggleArchive={handleToggleArchive}
        onRequestDelete={setDeleteTarget}
        onRequestClearAll={() => setClearModalOpen(true)}
        onLoadMore={() => void loadMoreConversations()}
      />

      <ChatArea
        userName={user.name}
        isDesktopSidebarOpen={isDesktopSidebarOpen}
        onOpenSidebar={() => {
          setIsMobileSidebarOpen(true);
          setIsDesktopSidebarOpen(true);
        }}
        activeConversation={activeConversation}
        messages={messages}
        loadingConversation={loadingConversation}
        sending={sending}
        errorMessage={errorMessage}
        onDismissError={() => setErrorMessage(null)}
        onNewChat={handleNewChat}
        onSendMessage={handleSendMessage}
        onRenameActive={async (title) => {
          if (activeConversation) {
            await handleRenameConversation(activeConversation.id, title);
          }
        }}
        onToggleFavoriteActive={async () => {
          if (activeConversation) {
            await handleToggleFavorite(
              activeConversation.id,
              !activeConversation.isFavorite,
            );
          }
        }}
        onRequestDeleteActive={() => {
          if (activeConversation) {
            setDeleteTarget(activeConversation);
          }
        }}
      />

      {/* Delete single conversation modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Conversation"
        description={`Are you sure you want to delete "${deleteTarget?.title ?? ""}"? All messages in this conversation will be permanently removed.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void confirmDeleteConversation()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Clear chat history modal */}
      <ConfirmModal
        open={clearModalOpen}
        title="Clear Chat History"
        description="This will permanently delete your conversation history."
        confirmLabel="Clear History"
        loading={clearing}
        extraContent={
          <label className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/4 px-3.5 py-2.5 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={keepFavoritesOnClear}
              onChange={(e) => setKeepFavoritesOnClear(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            <span>Keep favorite conversations</span>
          </label>
        }
        onConfirm={() => void confirmClearConversations()}
        onCancel={() => setClearModalOpen(false)}
      />
    </div>
  );
}

export function AppShell() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();

  if (isInitializing) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#090b10] text-white">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-400 ring-1 ring-indigo-500/30">
          <SparklesIcon className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <SpinnerIcon className="h-4 w-4 text-indigo-400" />
          <span>Restoring your workspace...</span>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return <AuthScreen />;
  }

  return <ChatWorkspace key={user.id} user={user} onLogout={logout} />;
}
