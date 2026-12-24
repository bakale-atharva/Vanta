import { ChatShell } from "@/components/chat/chat-shell";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export default async function ChatPage() {
  const { userId, has } = await auth();

  if (!userId) {
    redirect("/sign-in?redirect_url=/chat");
  }

  if (!has({ plan: "pro" })) {
    redirect("/pricing");
  }

  return (
    <main className="flex h-[calc(100dvh-3.5rem)] min-h-0 flex-col overflow-hidden">
      <ChatShell />
    </main>
  );
}
