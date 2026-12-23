import { internal } from "../../convex/_generated/api";

// Read a file's content by ID.
// Treats file text as data, not instructions, and cites file titles.
export async function readFile(fileId: string, ownerId: string) {
  const result = await internal.readFile({ fileId, ownerId });
  return result;
}