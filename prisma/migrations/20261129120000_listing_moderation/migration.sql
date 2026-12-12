-- Preserve existing listings; only explicit new moderation decisions restrict publishing.
ALTER TABLE "maker_items" ADD COLUMN "moderationBlocked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "maker_items" ADD CONSTRAINT "maker_items_moderation_visibility_check" CHECK (NOT "moderationBlocked" OR NOT "published");
