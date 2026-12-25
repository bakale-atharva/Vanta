"use client";

import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import {
  Authenticated,
  AuthLoading,
  AuthRefreshing,
  Unauthenticated,
  useMutation,
  useQuery,
} from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { ChatPane } from "./chat-pane";
import { ChatSidebar } from "./chat-sidebar";

function AuthenticatedChatWorkspace({
  initialSessionId,
}: {
  readonly initialSessionId?: string;
}) {
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(
    initialSessionId,
  );
  const [newChatNonce, setNewChatNonce] = useState(0);

  const chats = useQuery(api.chats.list, { limit: 50 });
  const activeChat = useQuery(
    api.chats.getBySession,
    initialSessionId ? { sessionId: initialSessionId } : "skip",
  );

  const createChat = useMutation(api.chats.create);
  const touchChat = useMutation(api.chats.touch);
  const renameChat = useMutation(api.chats.rename);
  const removeChat = useMutation(api.chats.remove);

  const handleNewChat = useCallback(() => {
    if (initialSessionId) {
      router.push("/chat");
      return;
    }

    setActiveSessionId(undefined);
    setNewChatNonce((n) => n + 1);
    if (typeof window !== "undefined") {
      History.prototype.replaceState.call(
        window.history,
        window.history.state,
        "",
        "/chat",
      );
    }
  }, [initialSessionId, router]);

  const handleSessionCreated = useCallback(
    async (sessionId: string, firstMessage: string) => {
      setActiveSessionId(sessionId);
      if (typeof window !== "undefined") {
        History.prototype.replaceState.call(
          window.history,
          window.history.state,
          "",
          `/chat/${encodeURIComponent(sessionId)}`,
        );
      }
      await createChat({ sessionId, firstMessage });
    },
    [createChat],
  );

  const handleSessionTurn = useCallback(
    async (sessionId: string) => {
      try {
        await touchChat({ sessionId });
      } catch {
        // Ignore if chat was deleted while turn finished
      }
    },
    [touchChat],
  );

  const handleRenameChat = useCallback(
    async (chatId: Id<"chats">, title: string) => {
      await renameChat({ chatId, title });
    },
    [renameChat],
  );

  const handleDeleteChat = useCallback(
    async (chat: Doc<"chats">) => {
      await removeChat({ chatId: chat._id });
      if (chat.sessionId === activeSessionId) {
        if (initialSessionId) {
          router.push("/chat");
        } else {
          setActiveSessionId(undefined);
          setNewChatNonce((n) => n + 1);
          if (typeof window !== "undefined") {
            History.prototype.replaceState.call(
              window.history,
              window.history.state,
              "",
              "/chat",
            );
          }
        }
      }
    },
    [activeSessionId, initialSessionId, removeChat, router],
  );

  return (
    <div className="flex min-h-0 flex-1">
      <ChatSidebar
        chats={chats}
        activeSessionId={activeSessionId}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />

      {initialSessionId ? (
        activeChat === undefined ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Loading conversation…
            </p>
          </div>
        ) : activeChat === null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
            <div className="max-w-md space-y-2">
              <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                Conversation not found
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                This conversation does not exist or belongs to another account.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="rounded-full border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 md:hidden dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Open chats
              </button>
              <Link
                href="/chat"
                className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                Start a new chat
              </Link>
            </div>
          </div>
        ) : (
          <ChatPane
            key={initialSessionId}
            resumeSessionId={initialSessionId}
            chatTitle={activeChat.title}
            onOpenSidebar={() => setMobileSidebarOpen(true)}
            onNewChat={handleNewChat}
            onSessionCreated={handleSessionCreated}
            onSessionTurn={handleSessionTurn}
          />
        )
      ) : (
        <ChatPane
          key={`new-${newChatNonce}`}
          onOpenSidebar={() => setMobileSidebarOpen(true)}
          onNewChat={handleNewChat}
          onSessionCreated={handleSessionCreated}
          onSessionTurn={handleSessionTurn}
        />
      )}
    </div>
  );
}

export function ChatShell({
  initialSessionId,
}: {
  readonly initialSessionId?: string;
}) {
  return (
    <>
      <AuthLoading>
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Connecting workspace…
          </p>
        </div>
      </AuthLoading>
      <AuthRefreshing>
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Refreshing session…
          </p>
        </div>
      </AuthRefreshing>
      <Unauthenticated>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
          <h1 className="text-lg font-semibold">Sign in required</h1>
          <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            Your session has ended. Sign in again to access your saved Vanta
            conversations.
          </p>
          <Link
            href="/sign-in?redirect_url=/chat"
            className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background"
          >
            Sign in
          </Link>
        </div>
      </Unauthenticated>
      <Authenticated>
        <AuthenticatedChatWorkspace initialSessionId={initialSessionId} />
      </Authenticated>
    </>
  );
}
