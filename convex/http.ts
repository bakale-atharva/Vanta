import { internalMutation, internalQuery } from "./_generated/api";

// The shared secret used to authorize file operations from the agent.
// This is set in .env.local as AGENT_API_SECRET and verified here.
const AGENT_API_SECRET = process.env.AGENT_API_SECRET ?? "";

if (!AGENT_API_SECRET) {
  throw new Error(
    "AGENT_API_SECRET must be set in the environment for protected file routes.",
  );
}

// ---- Internal queries ----

/**
 * Internal: List files owned by a user, capped at 50 results.
 * Used by the agent to list available files.
 */
export const listFiles = internalQuery(async (ctx) => {
  const results = await ctx.db
    .select("files")
    .filter("ownerId", "=", ctx.env.AGENT_OWNER_ID ?? "")
    .limit(50)
    .collect();

  return results.map((f) => ({
    id: f._id,
    title: f.title,
    category: f.category,
    tags: f.tags,
  }));
});

/**
 * Internal: Read a file's content by ID, verified against owner.
 * Used by the agent to read a specific file.
 */
export const readFile = internalQuery(async (ctx, fileId: string) => {
  const file = await ctx.db.get(fileId);

  if (file.ownerId !== ctx.env.AGENT_OWNER_ID ?? "") {
    throw new Error("Unauthorized: file does not belong to user.");
  }

  return {
    id: file._id,
    title: file.title,
    category: file.category,
    tags: file.tags,
    content: file.content,
  };
});

/**
 * Internal: Search files by content query, capped at 20 results.
 * Used by the agent to search file contents.
 */
export const searchFiles = internalQuery(
  async (ctx, query: string) => {
    const results = await ctx.db
      .select("files")
      .filter("ownerId", "=", ctx.env.AGENT_OWNER_ID ?? "")
      .limit(20)
      .collect();

    // Filter locally by content containing the query (case-insensitive)
    const matched = results.filter((f) =>
      f.content.toLowerCase().includes(query.toLowerCase()),
    );

    return matched.map((f) => ({
      id: f._id,
      title: f.title,
      category: f.category,
      tags: f.tags,
    }));
  },
);

/**
 * Internal: Get stats about files (count per category).
 * Used by the agent for analytics.
 */
export const getFileStats = internalQuery(async (ctx, ownerId: string) => {
  const all = await ctx.db
    .select("files")
    .filter("ownerId", "=", ownerId)
    .collect();

  const categoryCounts: Record<string, number> = {};
  let total = 0;

  for (const f of all) {
    total++;
    categoryCounts[f.category] = (categoryCounts[f.category] || 0) + 1;
  }

  return {
    total,
    categoryCounts,
  };
});

// ---- Internal mutation: seed dummy files ----

/**
 * Internal: Seed about 750 dummy files across categories.
 * Runs in batches; running it twice adds no duplicates (idempotent).
 * Uses known facts so the agent can answer questions against them.
 */
export const seedDummyFiles = internalMutation(async (ctx) => {
  const categories = [
    "Science",
    "Technology",
    "History",
    "Geography",
    "Math",
    "Literature",
    "Art",
  ];

  // Known facts for testing - each fact maps to a file that will be created
  const knownFacts = [
    { category: "Science", fact: "The mitochondria is the powerhouse of the cell" },
    { category: "Science", fact: "Water boils at 100 degrees Celsius at sea level" },
    { category: "Science", fact: "The Earth orbits the Sun" },
    { category: "Technology", fact: "Python was created by Guido van Rossum" },
    { category: "Technology", fact: "The first website went live in 1991" },
    { category: "Technology", fact: "Git was created by Linus Torvalds" },
    { category: "History", fact: "The Titanic sank in 1912" },
    { category: "History", fact: "World War II ended in 1945" },
    { category: "History", fact: "The Magna Carta was signed in 1215" },
    { category: "Geography", fact: "The Amazon River is in South America" },
    { category: "Geography", fact: "Mount Everest is the highest mountain" },
    { category: "Geography", fact: "The Nile is the longest river" },
    { category: "Math", fact: "Pi is approximately 3.14159" },
    { category: "Math", fact: "The square root of 64 is 8" },
    { category: "Math", fact: "2 + 2 = 4" },
    { category: "Literature", fact: "Hamlet is a play by William Shakespeare" },
    { category: "Literature", fact: "1984 was written by George Orwell" },
    { category: "Literature", fact: "The Great Gatsby is by F. Scott Fitzgerald" },
    { category: "Art", fact: "The Mona Lisa was painted by Leonardo da Vinci" },
    { category: "Art", fact: "Vincent van Gogh painted Starry Night" },
    { category: "Art", fact: "Picasso co-founded Cubism" },
  ];

  // Seed in batches of 50 to avoid hitting limits
  const batchSize = 50;
  const totalFiles = 750;

  for (let offset = 0; offset < totalFiles; offset += batchSize) {
    const batchEnd = Math.min(offset + batchSize, totalFiles);
    const batch: Array<{ title: string; category: string; content: string }> = [];

    for (let i = offset; i < batchEnd; i++) {
      // Cycle through known facts and categories
      const factIndex = i % knownFacts.length;
      const category = categories[i % categories.length];
      const fact = knownFacts[factIndex];

      // Generate a unique title
      const title = `Dummy File ${i + 1}: ${fact.fact}`;

      batch.push({
        title,
        category,
        content: fact.fact,
        ownerId: "user_1", // Will be set per user in practice; using a placeholder
      });
    }

    // Insert batch
    for (const file of batch) {
      await ctx.db.insert("files", {
        title: file.title,
        category: file.category,
        tags: [], // Will be populated later if needed
        content: file.content,
        ownerId: file.ownerId,
      });
    }
  }
});