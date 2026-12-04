CREATE TABLE `email_verification_codes` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`code_hash` char(64) NOT NULL,
	`attempts` smallint unsigned NOT NULL DEFAULT 0,
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `email_verification_codes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `member_profiles` MODIFY COLUMN `fitness_goal` enum('lose_weight','build_muscle','improve_endurance','stay_flexible','other');--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `activity_level` enum('beginner','active','athlete');--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `onboarding_completed_at` datetime;--> statement-breakpoint
ALTER TABLE `email_verification_codes` ADD CONSTRAINT `fk_email_verification_codes_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_email_verification_codes_user_id` ON `email_verification_codes` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_email_verification_codes_expires_at` ON `email_verification_codes` (`expires_at`);