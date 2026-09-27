CREATE TABLE `post_anime` (
	`post_id` integer NOT NULL,
	`media_item_key` text NOT NULL,
	`anime_source` text NOT NULL,
	`anime_id` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `post_anime_pair` ON `post_anime` (`post_id`,`media_item_key`);--> statement-breakpoint
CREATE INDEX `idx_post_anime_work_post` ON `post_anime` (`anime_source`,`anime_id`,`post_id`);--> statement-breakpoint
CREATE INDEX `idx_post_anime_post` ON `post_anime` (`post_id`);--> statement-breakpoint
ALTER TABLE `social_posts` ADD `spoiler` integer DEFAULT 0 NOT NULL;