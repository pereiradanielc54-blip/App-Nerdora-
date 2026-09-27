CREATE TABLE `translation_cache` (
	`source_hash` text PRIMARY KEY NOT NULL,
	`source_text` text NOT NULL,
	`translated_text` text NOT NULL,
	`source_language` text DEFAULT 'en' NOT NULL,
	`target_language` text DEFAULT 'pt-BR' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
