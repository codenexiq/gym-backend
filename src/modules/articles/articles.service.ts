import { desc, eq } from 'drizzle-orm';
import { db } from '../../db/client/index.js';
import { articles } from '../../db/schema/index.js';

export type ArticleSummary = {
  id: string;
  tag: string;
  title: string;
  description: string;
  imageUrl: string | null;
  authorName: string;
  authorAvatarUrl: string | null;
  /** ISO timestamp; the app formats it in the phone's own language and timezone. */
  publishedAt: string;
};

/** The newest published articles for the Home feed. */
export async function listArticles(limit = 10): Promise<ArticleSummary[]> {
  const rows = await db
    .select()
    .from(articles)
    .where(eq(articles.isPublished, true))
    .orderBy(desc(articles.publishedAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.publicId,
    tag: row.tag,
    title: row.title,
    description: row.description,
    imageUrl: row.imageUrl,
    authorName: row.authorName,
    authorAvatarUrl: row.authorAvatarUrl,
    publishedAt: row.publishedAt.toISOString(),
  }));
}
