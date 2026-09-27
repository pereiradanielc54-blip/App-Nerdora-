CREATE TABLE `friendships` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`requester_id` text NOT NULL,
	`addressee_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_friendships_pair` ON `friendships` (`requester_id`,`addressee_id`);--> statement-breakpoint
CREATE INDEX `idx_friendships_addressee_status` ON `friendships` (`addressee_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_friendships_requester_status` ON `friendships` (`requester_id`,`status`);--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `username` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `public_name` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `lists_public` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `user_profiles_username_unique` ON `user_profiles` (`username`);