ALTER TABLE `user_profiles` ADD `birth_date` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `gender` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `pronouns` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `state_ibge_id` integer;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `state_uf` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `state_name` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `city_ibge_id` integer;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `city_name` text;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `show_age` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `show_city` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `nearby_enabled` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX `idx_user_profiles_nearby_city` ON `user_profiles` (`nearby_enabled`,`city_ibge_id`);--> statement-breakpoint
CREATE INDEX `idx_user_profiles_nearby_state` ON `user_profiles` (`nearby_enabled`,`state_ibge_id`);