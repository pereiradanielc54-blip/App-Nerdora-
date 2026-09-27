CREATE TABLE `user_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`photo_key` text,
	`achievements` text DEFAULT '[]' NOT NULL,
	`featured_achievement` text,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
