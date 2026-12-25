import { ChatShell } from "@/components/chat/chat-shell";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function ChatSessionGate({
  params,
}: {
  readonly params: Promise<{ readonly sessionId: string }>;
}) {
  const { sessionId } = await params;
  const { userId, has } = await auth();

  const targetPath = `/chat/${encodeURIComponent(sessionId)}`;
  if (!userId) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(targetPath)}`);
  }

  if (!has({ plan: "pro" })) {
    redirect("/pricing");
  }

  let decodedSessionId = sessionId;
  try {
    decodedSessionId = decodeURIComponent(sessionId);
  } catch {
    decodedSessionId = sessionId;
  }

  return <ChatShell initialSessionId={decodedSessionId} />;
}

export default function ChatSessionPage({
  params,
}: PageProps<"/chat/[sessionId]">) {
  return (
    <main className="flex h-[calc(100dvh-3.5rem)] min-h-0 flex-col overflow-hidden">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center px-6 py-12">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Loading conversation…
            </p>
          </div>
        }
      >
        <ChatSessionGate params={params} />
      </Suspense>
    </main>
  );
}
