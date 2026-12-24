import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  assertChatOwner,
  clampChatListLimit,
  deriveChatTitle,
  normalizeChatTitle,
  requireChatUserId,
} from "../lib/chat-helpers";

const chatValidator = v.object({
  _id: v.id("chats"),
  _creationTime: v.number(),
  ownerId: v.string(),
  title: v.string(),
  sessionId: v.string(),
  createdAt: v.number(),
  updatedAt: v.number(),
});

function toError(message: string): ConvexError<string> {
  return new ConvexError(message);
}

export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  returns: v.array(chatValidator),
  handler: async (ctx, args): Promise<Doc<"chats">[]> => {
    let ownerId: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
    } catch (err) {
      throw toError((err as Error).message);
    }

    const limit = clampChatListLimit(args.limit);
    return await ctx.db
      .query("chats")
      .withIndex("by_owner_updated", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(limit);
  },
});

export const getBySession = query({
  args: {
    sessionId: v.string(),
  },
  returns: v.union(chatValidator, v.null()),
  handler: async (ctx, args): Promise<Doc<"chats"> | null> => {
    let ownerId: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
    } catch (err) {
      throw toError((err as Error).message);
    }

    const sessionId = args.sessionId.trim();
    if (!sessionId) {
      return null;
    }

    const chat = await ctx.db
      .query("chats")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .first();

    if (!chat || chat.ownerId !== ownerId) {
      return null;
    }

    return chat;
  },
});

export const create = mutation({
  args: {
    sessionId: v.string(),
    title: v.optional(v.string()),
    firstMessage: v.optional(v.string()),
  },
  returns: v.id("chats"),
  handler: async (ctx, args) => {
    let ownerId: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
    } catch (err) {
      throw toError((err as Error).message);
    }

    const sessionId = args.sessionId.trim();
    if (!sessionId) {
      throw toError("Session ID is required.");
    }

    const existing = await ctx.db
      .query("chats")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .first();

    if (existing) {
      if (existing.ownerId !== ownerId) {
        throw toError("Forbidden: you do not own this chat.");
      }
      return existing._id;
    }

    let title: string;
    if (args.title && args.title.trim().length > 0) {
      title = normalizeChatTitle(args.title);
    } else if (args.firstMessage !== undefined) {
      title = deriveChatTitle(args.firstMessage);
    } else {
      title = "New chat";
    }

    const now = Date.now();
    return await ctx.db.insert("chats", {
      ownerId,
      title,
      sessionId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const touch = mutation({
  args: {
    sessionId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let ownerId: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
    } catch (err) {
      throw toError((err as Error).message);
    }

    const sessionId = args.sessionId.trim();
    if (!sessionId) {
      return null;
    }

    const existing = await ctx.db
      .query("chats")
      .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
      .first();

    let chat: Doc<"chats">;
    try {
      chat = assertChatOwner(existing, ownerId);
    } catch (err) {
      throw toError((err as Error).message);
    }

    await ctx.db.patch("chats", chat._id, {
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const rename = mutation({
  args: {
    chatId: v.id("chats"),
    title: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let ownerId: string;
    let nextTitle: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
      nextTitle = normalizeChatTitle(args.title);
    } catch (err) {
      throw toError((err as Error).message);
    }

    const existing = await ctx.db.get("chats", args.chatId);
    let chat: Doc<"chats">;
    try {
      chat = assertChatOwner(existing, ownerId);
    } catch (err) {
      throw toError((err as Error).message);
    }

    await ctx.db.patch("chats", chat._id, {
      title: nextTitle,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const remove = mutation({
  args: {
    chatId: v.id("chats"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let ownerId: string;
    try {
      ownerId = requireChatUserId(await ctx.auth.getUserIdentity());
    } catch (err) {
      throw toError((err as Error).message);
    }

    const existing = await ctx.db.get("chats", args.chatId);
    let chat: Doc<"chats">;
    try {
      chat = assertChatOwner(existing, ownerId);
    } catch (err) {
      throw toError((err as Error).message);
    }

    await ctx.db.delete("chats", chat._id);
    return null;
  },
});
