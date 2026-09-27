CREATE TABLE `admin_roles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `media_items` (
	`key` text PRIMARY KEY NOT NULL,
	`type` text DEFAULT 'anime' NOT NULL,
	`provider` text NOT NULL,
	`external_id` text NOT NULL,
	`title` text NOT NULL,
	`cover` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_provider_identity` ON `media_items` (`type`,`provider`,`external_id`);--> statement-breakpoint
CREATE TABLE `poll_votes` (
	`post_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`option` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `poll_user` ON `poll_votes` (`post_id`,`user_id`);--> statement-breakpoint
ALTER TABLE `social_posts` ADD `post_type` text DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE `social_posts` ADD `poll_options` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `social_posts` ADD `review_rating` integer;--> statement-breakpoint
ALTER TABLE `social_posts` ADD `media_item_key` text;