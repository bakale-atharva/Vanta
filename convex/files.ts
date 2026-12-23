import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";

const MAX_SEARCH_LIMIT = 20;
const DEFAULT_SEARCH_LIMIT = 10;
const MAX_LIST_LIMIT = 50;
const DEFAULT_LIST_LIMIT = 20;
const MAX_SEED_BATCH = 100;
const DEFAULT_SEED_BATCH = 50;
const SNIPPET_LENGTH = 240;
const TOTAL_DUMMY_FILES = 750;

export function clampLimit(
  value: number | undefined,
  fallback: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(Math.max(Math.floor(value), 1), max);
}

const fileDoc = v.object({
  _id: v.id("files"),
  _creationTime: v.number(),
  title: v.string(),
  category: v.string(),
  tags: v.array(v.string()),
  content: v.string(),
});

export const searchFiles = internalQuery({
  args: {
    query: v.string(),
    category: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      _id: v.id("files"),
      title: v.string(),
      category: v.string(),
      tags: v.array(v.string()),
      snippet: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const limit = clampLimit(args.limit, DEFAULT_SEARCH_LIMIT, MAX_SEARCH_LIMIT);
    const q = args.query.trim();
    const category = args.category?.trim();
    if (!q) return [];

    const results = await ctx.db
      .query("files")
      .withSearchIndex("search_content", (s) =>
        category ? s.search("content", q).eq("category", category) : s.search("content", q),
      )
      .take(limit);

    return results.map((f) => ({
      _id: f._id,
      title: f.title,
      category: f.category,
      tags: f.tags,
      snippet: f.content.slice(0, SNIPPET_LENGTH),
    }));
  },
});

export const readFile = internalQuery({
  args: {
    fileId: v.string(),
  },
  returns: v.union(fileDoc, v.null()),
  handler: async (ctx, args) => {
    const normalizedId = ctx.db.normalizeId("files", args.fileId.trim());
    if (!normalizedId) return null;
    const file = await ctx.db.get("files", normalizedId);
    return file ?? null;
  },
});

export const listFiles = internalQuery({
  args: {
    category: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  returns: v.array(
    v.object({
      _id: v.id("files"),
      title: v.string(),
      category: v.string(),
      tags: v.array(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const limit = clampLimit(args.limit, DEFAULT_LIST_LIMIT, MAX_LIST_LIMIT);
    const category = args.category?.trim();

    const rows = category
      ? await ctx.db
          .query("files")
          .withIndex("by_category", (q) => q.eq("category", category))
          .take(limit)
      : await ctx.db.query("files").take(limit);

    return rows.map((f) => ({
      _id: f._id,
      title: f.title,
      category: f.category,
      tags: f.tags,
    }));
  },
});

export const stats = internalQuery({
  args: {},
  returns: v.object({
    total: v.number(),
    categories: v.array(
      v.object({
        category: v.string(),
        count: v.number(),
      }),
    ),
  }),
  handler: async (ctx) => {
    const rows = await ctx.db.query("fileStats").take(50);
    const categories = rows
      .map((row) => ({ category: row.category, count: row.count }))
      .sort((a, b) => a.category.localeCompare(b.category));
    const total = categories.reduce((sum, item) => sum + item.count, 0);
    return { total, categories };
  },
});

type SeedFileInput = {
  title: string;
  category: string;
  tags: string[];
  content: string;
};

const KNOWN_FILES: readonly SeedFileInput[] = [
  {
    category: "Science",
    title: "Mitochondria Overview",
    tags: ["biology", "cells", "known-fact"],
    content:
      "The mitochondria is the powerhouse of the cell, generating ATP through cellular respiration.",
  },
  {
    category: "Science",
    title: "Boiling Point of Water",
    tags: ["chemistry", "physics", "known-fact"],
    content:
      "Pure water boils at 100 degrees Celsius (212 degrees Fahrenheit) at standard sea-level pressure.",
  },
  {
    category: "Science",
    title: "Earth Solar Orbit",
    tags: ["astronomy", "known-fact"],
    content:
      "The Earth orbits the Sun once every 365.25 days at an average distance of 1 astronomical unit.",
  },
  {
    category: "Science",
    title: "Aurora Station — Power Budget",
    tags: ["aurora-station", "engineering", "science"],
    content:
      "Aurora Station draws 42 kilowatts from its solar arrays and stores 180 kilowatt-hours in sodium-ion batteries.",
  },
  {
    category: "Technology",
    title: "Aurora Station — Telemetry Stack",
    tags: ["aurora-station", "telemetry", "technology"],
    content:
      "Aurora Station runs its telemetry pipeline on Rust sensors and transmits compressed packets every 15 seconds.",
  },
  {
    category: "History",
    title: "Aurora Station — Founding Log",
    tags: ["aurora-station", "history", "expedition"],
    content:
      "Aurora Station was commissioned in October 2024 under Commander Elena Vance as a high-altitude research outpost.",
  },
  {
    category: "Technology",
    title: "Python Language Origin",
    tags: ["programming", "known-fact"],
    content:
      "Python was created by Guido van Rossum and first released in 1991 with an emphasis on code readability.",
  },
  {
    category: "Technology",
    title: "First World Wide Web Site",
    tags: ["web", "cern", "known-fact"],
    content:
      "The first website went live at CERN in 1991, published by Tim Berners-Lee to document the World Wide Web project.",
  },
  {
    category: "Technology",
    title: "Git Version Control Origin",
    tags: ["git", "linux", "known-fact"],
    content:
      "Git was created by Linus Torvalds in 2005 to manage Linux kernel development after BitKeeper access ended.",
  },
  {
    category: "History",
    title: "RMS Titanic Sinking",
    tags: ["maritime", "1912", "known-fact"],
    content:
      "The RMS Titanic sank in the North Atlantic Ocean on April 15, 1912 after striking an iceberg.",
  },
  {
    category: "History",
    title: "End of World War II",
    tags: ["1945", "modern-history", "known-fact"],
    content:
      "World War II ended in 1945 following the Allied victories in Europe in May and the Pacific in September.",
  },
  {
    category: "History",
    title: "Magna Carta Charter",
    tags: ["medieval", "1215", "known-fact"],
    content:
      "The Magna Carta was sealed by King John of England at Runnymede in 1215.",
  },
  {
    category: "Geography",
    title: "Amazon River Basin",
    tags: ["rivers", "south-america", "known-fact"],
    content:
      "The Amazon River flows across South America and discharges more water than any other river on Earth.",
  },
  {
    category: "Geography",
    title: "Mount Everest Elevation",
    tags: ["mountains", "himalayas", "known-fact"],
    content:
      "Mount Everest, located in the Himalayas on the Nepal-Tibet border, is the highest mountain above sea level at 8,848.86 meters.",
  },
  {
    category: "Geography",
    title: "Nile River Profile",
    tags: ["rivers", "africa", "known-fact"],
    content:
      "The Nile River flows northward through northeastern Africa for roughly 6,650 kilometers into the Mediterranean Sea.",
  },
  {
    category: "Math",
    title: "Mathematical Constant Pi",
    tags: ["geometry", "constants", "known-fact"],
    content:
      "Pi is the ratio of a circle's circumference to its diameter, approximately 3.14159.",
  },
  {
    category: "Math",
    title: "Square Root of 64",
    tags: ["arithmetic", "known-fact"],
    content:
      "The principal square root of 64 is 8 because 8 multiplied by 8 equals 64.",
  },
  {
    category: "Math",
    title: "Pythagorean Identity Note",
    tags: ["geometry", "triangles", "known-fact"],
    content:
      "For any right triangle with legs a and b and hypotenuse c, a^2 + b^2 = c^2; for example, 3-4-5.",
  },
  {
    category: "Literature",
    title: "Hamlet by William Shakespeare",
    tags: ["drama", "shakespeare", "known-fact"],
    content:
      "Hamlet is a tragedy written by William Shakespeare around 1600, set in Denmark.",
  },
  {
    category: "Literature",
    title: "1984 by George Orwell",
    tags: ["dystopian", "orwell", "known-fact"],
    content:
      "The dystopian novel 1984 was written by George Orwell and published in 1949.",
  },
  {
    category: "Literature",
    title: "The Great Gatsby",
    tags: ["american-lit", "fitzgerald", "known-fact"],
    content:
      "The Great Gatsby was written by F. Scott Fitzgerald and published in 1925.",
  },
  {
    category: "Art",
    title: "Mona Lisa Painting",
    tags: ["renaissance", "louvre", "known-fact"],
    content:
      "The Mona Lisa was painted by Leonardo da Vinci in the early sixteenth century and hangs in the Louvre.",
  },
  {
    category: "Art",
    title: "The Starry Night",
    tags: ["post-impressionism", "van-gogh", "known-fact"],
    content:
      "Vincent van Gogh painted The Starry Night in June 1889 while staying at Saint-Remy-de-Provence.",
  },
  {
    category: "Art",
    title: "Origins of Cubism",
    tags: ["modern-art", "picasso", "known-fact"],
    content:
      "Pablo Picasso and Georges Braque co-founded the Cubist movement in Paris in the early twentieth century.",
  },
] as const;

const ARCHIVE_TEMPLATES = [
  {
    category: "Science",
    topics: ["Atmospheric Sampling", "Marine Acoustics", "Enzyme Kinetics", "Glacier Core", "Seismic Drift"],
    metrics: ["pH 7.42", "3.8 m/s", "14.6 kPa", "298 K", "0.94 correlation"],
  },
  {
    category: "Technology",
    topics: ["Cache Invalidation", "Queue Backpressure", "Edge Routing", "Schema Migration", "Snapshot Diff"],
    metrics: ["p95 18 ms", "99.94% uptime", "420 req/s", "12 MB heap", "0 dropped frames"],
  },
  {
    category: "History",
    topics: ["Harbor Ledger", "Railway Timetable", "Guild Ordinance", "Observatory Almanac", "Postal Treaty"],
    metrics: ["1842 charter", "1889 annex", "1907 census", "1924 dispatch", "1958 archive"],
  },
  {
    category: "Geography",
    topics: ["Watershed Survey", "Fjord Bathymetry", "Steppe Rainfall", "Atoll Reef", "Plateau Wind"],
    metrics: ["1,240 m elevation", "620 mm/yr", "41.2 N latitude", "18 km basin", "7.4 km ridge"],
  },
  {
    category: "Math",
    topics: ["Matrix Conditioning", "Prime Gap Table", "Markov Mixing", "Spline Error", "Lattice Packing"],
    metrics: ["cond 1.42", "epsilon 1e-6", "rank 12", "eigenvalue 0.87", "residual 0.003"],
  },
  {
    category: "Literature",
    topics: ["Folio Collation", "Epistolary Draft", "Sonnet Meter", "Translator Preface", "Stage Direction"],
    metrics: ["quarto B", "14 lines", "act III scene 2", "marginalia 19", "1911 edition"],
  },
  {
    category: "Art",
    topics: ["Pigment Assay", "Etching Plate", "Fresco Plaster", "Woodcut Block", "Gallery Provenance"],
    metrics: ["ultramarine", "copperplate", "gesso ground", "18x24 in", "lot 408"],
  },
] as const;

const REGIONS = ["North", "East", "South", "West", "Central", "Coastal", "Alpine"] as const;

export function buildDummyFile(index: number): SeedFileInput {
  if (index < KNOWN_FILES.length) {
    const known = KNOWN_FILES[index];
    return {
      title: `File ${String(index + 1).padStart(4, "0")}: ${known.title}`,
      category: known.category,
      tags: [...known.tags],
      content: known.content,
    };
  }

  const offset = index - KNOWN_FILES.length;
  const tpl = ARCHIVE_TEMPLATES[offset % ARCHIVE_TEMPLATES.length];
  const topic = tpl.topics[Math.floor(offset / ARCHIVE_TEMPLATES.length) % tpl.topics.length];
  const metric = tpl.metrics[Math.floor(offset / (ARCHIVE_TEMPLATES.length * tpl.topics.length)) % tpl.metrics.length];
  const region = REGIONS[(offset * 3) % REGIONS.length];
  const lotNumber = 100 + offset;
  const n = index + 1;

  return {
    title: `File ${String(n).padStart(4, "0")}: ${region} ${topic} Note #${lotNumber}`,
    category: tpl.category,
    tags: [
      tpl.category.toLowerCase(),
      region.toLowerCase(),
      `batch-${Math.floor(index / DEFAULT_SEED_BATCH) + 1}`,
    ],
    content: `${region} ${topic} observation #${lotNumber} in ${tpl.category}. Recorded measurement: ${metric}. Filed as synthetic archive record ${n} of ${TOTAL_DUMMY_FILES}.`,
  };
}

export const seedDummyFiles = internalMutation({
  args: {
    start: v.optional(v.number()),
    count: v.optional(v.number()),
  },
  returns: v.object({
    inserted: v.number(),
    skipped: v.number(),
    start: v.number(),
    end: v.number(),
    totalTarget: v.number(),
  }),
  handler: async (ctx, args) => {
    const startRaw = typeof args.start === "number" && Number.isFinite(args.start)
      ? Math.floor(args.start)
      : 0;
    const countRaw = typeof args.count === "number" && Number.isFinite(args.count)
      ? Math.floor(args.count)
      : DEFAULT_SEED_BATCH;

    const start = Math.max(0, Math.min(startRaw, TOTAL_DUMMY_FILES));
    const count = Math.max(0, Math.min(countRaw, MAX_SEED_BATCH));
    const end = Math.min(start + count, TOTAL_DUMMY_FILES);

    let inserted = 0;
    let skipped = 0;
    const categoryDeltas = new Map<string, number>();

    for (let i = start; i < end; i++) {
      const doc = buildDummyFile(i);
      const existing = await ctx.db
        .query("files")
        .withIndex("by_title", (q) => q.eq("title", doc.title))
        .first();

      if (existing) {
        skipped++;
        continue;
      }

      await ctx.db.insert("files", doc);
      inserted++;
      categoryDeltas.set(doc.category, (categoryDeltas.get(doc.category) ?? 0) + 1);
    }

    for (const [category, delta] of categoryDeltas.entries()) {
      const stat = await ctx.db
        .query("fileStats")
        .withIndex("by_category", (q) => q.eq("category", category))
        .first();
      if (stat) {
        await ctx.db.patch("fileStats", stat._id, { count: stat.count + delta });
      } else {
        await ctx.db.insert("fileStats", { category, count: delta });
      }
    }

    return { inserted, skipped, start, end, totalTarget: TOTAL_DUMMY_FILES };
  },
});
