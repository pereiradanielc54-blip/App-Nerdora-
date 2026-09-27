CREATE TABLE `streaming_link_submissions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`anime_key` text NOT NULL,
	`anime_title` text NOT NULL,
	`platform` text NOT NULL,
	`url` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`submitted_by` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`reviewed_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_streaming_links_anime_status` ON `streaming_link_submissions` (`anime_key`,`status`);--> statement-breakpoint
CREATE INDEX `idx_streaming_links_status_created` ON `streaming_link_submissions` (`status`,`created_at`);