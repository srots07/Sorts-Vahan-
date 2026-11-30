import { prisma } from "@/lib/prisma";
import { mergeRecentSearch } from "@/lib/customer-account";

/** Adds a search to the customer's history (Account → Recent searches). */
export async function recordRecentSearch(userId: string, query: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { recentSearches: true } });
  if (!user) return;
  const next = mergeRecentSearch(user.recentSearches, query);
  if (next.join("\n") === user.recentSearches.join("\n")) return;
  await prisma.user.update({ where: { id: userId }, data: { recentSearches: next } });
}
