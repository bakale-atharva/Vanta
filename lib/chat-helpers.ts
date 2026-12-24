export const DEFAULT_CHAT_LIST_LIMIT = 50;
export const MAX_CHAT_LIST_LIMIT = 100;
export const MAX_DERIVED_TITLE_LENGTH = 60;
export const MAX_CHAT_TITLE_LENGTH = 80;

export type ChatIdentityLike = {
  readonly subject: string;
} | null;

export function deriveChatTitle(firstMessage: string): string {
  const normalized = firstMessage.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return "New chat";
  }
  if (normalized.length <= MAX_DERIVED_TITLE_LENGTH) {
    return normalized;
  }

  const slice = normalized.slice(0, MAX_DERIVED_TITLE_LENGTH);
  const lastSpace = slice.lastIndexOf(" ");
  const boundary = lastSpace >= 24 ? slice.slice(0, lastSpace) : slice;
  return `${boundary.trimEnd()}…`;
}

export function normalizeChatTitle(title: string): string {
  const normalized = title.replace(/\s+/g, " ").trim();
  if (!normalized) {
    throw new Error("Chat title cannot be empty.");
  }
  return normalized.slice(0, MAX_CHAT_TITLE_LENGTH);
}

export function requireChatUserId(identity: ChatIdentityLike): string {
  const subject = identity?.subject?.trim();
  if (!subject) {
    throw new Error("Authentication required.");
  }
  return subject;
}

export function assertChatOwner<T extends { readonly ownerId: string }>(
  chat: T | null,
  ownerId: string,
): T {
  if (!chat) {
    throw new Error("Chat not found.");
  }
  if (chat.ownerId !== ownerId) {
    throw new Error("Forbidden: you do not own this chat.");
  }
  return chat;
}

export function clampChatListLimit(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_CHAT_LIST_LIMIT;
  }
  return Math.min(Math.max(Math.floor(value), 1), MAX_CHAT_LIST_LIMIT);
}
