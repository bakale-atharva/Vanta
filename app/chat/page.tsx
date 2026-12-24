import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { QuickChat } from "./quick-chat";

export default async function ChatPage() {
  const { userId, has } = await auth();

  if (!userId) {
    redirect("/sign-in?redirect_url=/chat");
  }

  if (!has({ plan: "pro" })) {
    redirect("/pricing");
  }

  return (
    <main className="flex flex-1 flex-col">
      <QuickChat />
    </main>
  );
}
