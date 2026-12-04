ALTER TABLE `password_reset_tokens` DROP INDEX `uq_password_reset_tokens_token_hash`;--> statement-breakpoint
ALTER TABLE `password_reset_tokens` ADD `attempts` smallint unsigned DEFAULT 0 NOT NULL;