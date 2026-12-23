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
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Vanta Chat</h1>
      <p className="max-w-md text-zinc-600 dark:text-zinc-400">
        Your Pro plan is active. Chat with Vanta is coming in a later phase.
      </p>
    </main>
  );
}
