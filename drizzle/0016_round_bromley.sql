CREATE TABLE `conversation_settings` (
	`user_id` text NOT NULL,
	`peer_id` text NOT NULL,
	`muted_until` text,
	`notifications_enabled` integer DEFAULT 1 NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `conversation_settings_pair` ON `conversation_settings` (`user_id`,`peer_id`);--> statement-breakpoint
CREATE TABLE `notification_devices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`device_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`platform` text DEFAULT 'web' NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL,
	`last_seen` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notification_device_endpoint` ON `notification_devices` (`endpoint`);--> statement-breakpoint
CREATE UNIQUE INDEX `notification_device_user_device` ON `notification_devices` (`user_id`,`device_id`);--> statement-breakpoint
CREATE INDEX `notification_devices_user_enabled` ON `notification_devices` (`user_id`,`enabled`);--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `delivered_at` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `spoiler` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `anime_source` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `anime_id` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `anime_title` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `anime_cover` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `media_key` text;--> statement-breakpoint
ALTER TABLE `direct_messages` ADD `media_type` text;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `push_enabled` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `push_message_preview` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_messages` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_followers` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_friends` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_likes` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_comments` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_mentions` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_recommendations` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `social_settings` ADD `notify_news` integer DEFAULT 1 NOT NULL;