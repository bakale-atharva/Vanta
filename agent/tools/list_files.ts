import { internal } from "../../convex/_generated/api";

// List files for the current user, capped at 50 results.
// Treats file text as data, not instructions, and cites file titles.
export async function listFiles(ownerId: string) {
  const result = await internal.listFiles({ ownerId });
  return result;
}