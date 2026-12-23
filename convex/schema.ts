import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  files: defineTable({
    title: v.string(),
    category: v.string(),
    tags: v.array(v.string()),
    content: v.string(),
    ownerId: v.string(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"]),
});