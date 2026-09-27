CREATE TABLE `user_lists` (
	`user_id` text PRIMARY KEY NOT NULL,
	`planned` text DEFAULT '[]' NOT NULL,
	`watching` text DEFAULT '[]' NOT NULL,
	`completed` text DEFAULT '[]' NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
