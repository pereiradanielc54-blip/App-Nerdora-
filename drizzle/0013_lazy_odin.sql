CREATE TABLE `blocked_streaming_links` (
	`anime_key` text NOT NULL,
	`url` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `blocked_streaming_pair` ON `blocked_streaming_links` (`anime_key`,`url`);--> statement-breakpoint
CREATE TABLE `catalog_entries` (
	`key` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`aliases` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `catalog_status` ON `catalog_entries` (`status`,`updated_at`);--> statement-breakpoint
CREATE TABLE `catalog_revisions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`version` integer NOT NULL,
	`snapshot` text NOT NULL,
	`actor_id` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_revision_version` ON `catalog_revisions` (`key`,`version`);