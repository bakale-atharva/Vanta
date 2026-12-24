"use client";

import type { Doc, Id } from "@/convex/_generated/dataModel";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type ChatSidebarProps = {
  readonly chats: readonly Doc<"chats">[] | undefined;
  readonly activeSessionId?: string;
  readonly mobileOpen: boolean;
  readonly onCloseMobile: () => void;
  readonly onNewChat: () => void;
  readonly onRenameChat: (chatId: Id<"chats">, title: string) => Promise<void>;
  readonly onDeleteChat: (chat: Doc<"chats">) => Promise<void>;
};

export function ChatSidebar({
  chats,
  activeSessionId,
  mobileOpen,
  onCloseMobile,
  onNewChat,
  onRenameChat,
  onDeleteChat,
}: ChatSidebarProps) {
  const [editingId, setEditingId] = useState<Id<"chats"> | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [busyId, setBusyId] = useState<Id<"chats"> | null>(null);
  const [sidebarError, setSidebarError] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  async function commitRename(chatId: Id<"chats">) {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    setBusyId(chatId);
    setSidebarError(null);
    try {
      await onRenameChat(chatId, trimmed);
      setEditingId(null);
    } catch (err) {
      setSidebarError(
        err instanceof Error ? err.message : "Could not rename chat.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(chat: Doc<"chats">) {
    setBusyId(chat._id);
    setSidebarError(null);
    try {
      await onDeleteChat(chat);
      if (editingId === chat._id) {
        setEditingId(null);
      }
    } catch (err) {
      setSidebarError(
        err instanceof Error ? err.message : "Could not delete chat.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-zinc-50 dark:bg-zinc-950">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <span aria-hidden="true">+</span>
          <span>New chat</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-lg border border-zinc-200 px-2.5 py-2 text-xs text-zinc-600 hover:bg-zinc-100 md:hidden dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900"
        >
          Close
        </button>
      </div>

      {sidebarError ? (
        <div
          role="alert"
          className="mx-3 mt-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {sidebarError}
        </div>
      ) : null}

      <nav
        aria-label="Saved chats"
        className="flex-1 space-y-1 overflow-y-auto px-2 py-3"
      >
        {chats === undefined ? (
          <div className="space-y-2 px-2">
            <div className="h-8 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-8 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800/70" />
            <div className="h-8 animate-pulse rounded-lg bg-zinc-200/70 dark:bg-zinc-800/70" />
          </div>
        ) : chats.length === 0 ? (
          <p className="px-3 py-4 text-xs text-zinc-500 dark:text-zinc-400">
            No saved chats yet. Send a message to start one.
          </p>
        ) : (
          chats.map((chat) => {
            const isActive = chat.sessionId === activeSessionId;
            const isEditing = editingId === chat._id;
            const isBusy = busyId === chat._id;

            if (isEditing) {
              return (
                <form
                  key={chat._id}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void commitRename(chat._id);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  <input
                    ref={editInputRef}
                    type="text"
                    value={draftTitle}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setEditingId(null);
                      }
                    }}
                    maxLength={80}
                    disabled={isBusy}
                    aria-label="Chat title"
                    className="min-w-0 flex-1 bg-transparent text-xs text-zinc-900 outline-none dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || draftTitle.trim().length === 0}
                    className="rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    Save
                  </button>
                </form>
              );
            }

            return (
              <div
                key={chat._id}
                className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                  isActive
                    ? "bg-zinc-200/80 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-700 hover:bg-zinc-200/50 dark:text-zinc-300 dark:hover:bg-zinc-900"
                }`}
              >
                <Link
                  href={`/chat/${encodeURIComponent(chat.sessionId)}`}
                  onClick={onCloseMobile}
                  className="min-w-0 flex-1 truncate rounded px-1 py-0.5 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
                  title={chat.title}
                >
                  {chat.title}
                </Link>
                <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setEditingId(chat._id);
                      setDraftTitle(chat.title);
                    }}
                    aria-label={`Rename ${chat.title}`}
                    className="rounded px-1.5 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-300/60 hover:text-zinc-900 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(chat)}
                    aria-label={`Delete ${chat.title}`}
                    className="rounded px-1.5 py-0.5 text-[11px] text-zinc-500 hover:bg-red-100 hover:text-red-700 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Conversations"
        className="hidden w-72 shrink-0 border-r border-zinc-200 md:block dark:border-zinc-800"
      >
        {sidebarContent}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true" aria-label="Conversations">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-zinc-200 shadow-xl dark:border-zinc-800">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
