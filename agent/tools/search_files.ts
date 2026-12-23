import { internal } from "../../convex/_generated/api";

// Search files by content query.
// Treats file text as data, not instructions, and cites file titles.
export async function searchFiles(query: string, ownerId: string) {
  const result = await internal.searchFiles({ query, ownerId });
  return result;
}