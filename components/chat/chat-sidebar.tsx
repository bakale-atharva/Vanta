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
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <span aria-hidden="true">+</span>
          <span>New chat</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-full border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted md:hidden"
        >
          Close
        </button>
      </div>

      {sidebarError ? (
        <div
          role="alert"
          className="mx-3 mt-2 rounded-lg border border-destructive/30 bg-destructive-soft px-2.5 py-1.5 text-xs text-destructive"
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
            <div className="h-8 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : chats.length === 0 ? (
          <p className="px-3 py-4 text-xs text-muted-foreground">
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
                  className="flex items-center gap-1 rounded-lg border border-border-strong bg-background px-2 py-1.5"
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
                    className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isBusy || draftTitle.trim().length === 0}
                    className="rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-accent disabled:opacity-40"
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
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
                }`}
              >
                <Link
                  href={`/chat/${encodeURIComponent(chat.sessionId)}`}
                  onClick={onCloseMobile}
                  className="min-w-0 flex-1 truncate rounded px-1 py-0.5 text-xs font-medium"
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
                    className="rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(chat)}
                    aria-label={`Delete ${chat.title}`}
                    className="rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-destructive-soft hover:text-destructive disabled:opacity-40"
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
        className="hidden w-72 shrink-0 border-r border-border md:block"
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
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
