-- Imported stories keep a link to their publisher.
ALTER TABLE "Article" ADD COLUMN "sourceName" TEXT;
ALTER TABLE "Article" ADD COLUMN "sourceUrl" TEXT;

-- Every feed link already imported, kept after its draft is deleted so a rejected story never comes back.
CREATE TABLE "news_feed_items" (
    "sourceUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_feed_items_pkey" PRIMARY KEY ("sourceUrl")
);
