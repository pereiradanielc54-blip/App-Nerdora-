ALTER TABLE `user_profiles` ADD `google_photo_url` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `cover_key` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `owned_frames` text DEFAULT '["inicio","sakura","oceano","folha","brasa"]' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `equipped_frame` text DEFAULT 'inicio' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `coins` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `claimed_missions` text DEFAULT '[]' NOT NULL;