import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  files: defineTable({
    title: v.string(),
    category: v.string(),
    tags: v.array(v.string()),
    content: v.string(),
  })
    .index("by_category", ["category"])
    .index("by_title", ["title"])
    .searchIndex("search_content", {
      searchField: "content",
      filterFields: ["category"],
    }),
  fileStats: defineTable({
    category: v.string(),
    count: v.number(),
  }).index("by_category", ["category"]),
});
