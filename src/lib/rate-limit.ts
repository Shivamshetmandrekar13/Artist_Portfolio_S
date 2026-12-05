import "server-only";
import { headers } from "next/headers";

const buckets = new Map<string, number[]>();

/**
 * Best-effort, in-memory limit: at most `max` calls per `windowMs` per client
 * IP for a given key. Memory is per server instance, so on serverless hosting
 * it slows down abuse rather than stopping it outright.
 */
export async function rateLimit(key: string, max: number, windowMs: number) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const id = `${key}:${ip}`;
  const now = Date.now();
  const hits = (buckets.get(id) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(id, hits);
    return false;
  }
  hits.push(now);
  buckets.set(id, hits);
  // Keep the map from growing without bound.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  }
  return true;
}
