CREATE TABLE `social_posts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`author_id` text NOT NULL,
	`kind` text DEFAULT 'post' NOT NULL,
	`content` text NOT NULL,
	`anime_id` text,
	`anime_title` text,
	`anime_cover` text,
	`expires_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_social_posts_created` ON `social_posts` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_social_posts_author_created` ON `social_posts` (`author_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_social_posts_kind_expires` ON `social_posts` (`kind`,`expires_at`);--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `equipped_theme` text DEFAULT 'inicio-theme' NOT NULL;