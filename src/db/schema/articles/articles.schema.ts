import {
  boolean,
  datetime,
  index,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';
import { createdAt, primaryId, publicId, updatedAt } from '../shared/index.js';

// Tips and articles shown on Home. Written by the gym, read by everyone.
export const articles = mysqlTable(
  'articles',
  {
    id: primaryId(),
    publicId: publicId(),
    tag: varchar('tag', { length: 40 }).notNull(),
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description').notNull(),
    imageUrl: varchar('image_url', { length: 500 }),
    authorName: varchar('author_name', { length: 100 }).notNull(),
    authorAvatarUrl: varchar('author_avatar_url', { length: 500 }),
    publishedAt: datetime('published_at', { mode: 'date' }).notNull(),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('uq_articles_public_id').on(t.publicId),
    // The feed: published articles, newest first.
    index('idx_articles_published').on(t.isPublished, t.publishedAt),
  ],
);
