CREATE TABLE `daily_activity` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`activity_date` date NOT NULL,
	`steps` int unsigned NOT NULL DEFAULT 0,
	`calories_burned` int unsigned NOT NULL DEFAULT 0,
	`active_minutes` smallint unsigned NOT NULL DEFAULT 0,
	`water_ml` int unsigned NOT NULL DEFAULT 0,
	`sleep_minutes` smallint unsigned NOT NULL DEFAULT 0,
	`avg_heart_rate` tinyint unsigned,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_activity_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_daily_activity_user_date` UNIQUE(`user_id`,`activity_date`),
	CONSTRAINT `chk_daily_activity_active_minutes` CHECK(`daily_activity`.`active_minutes` <= 1440),
	CONSTRAINT `chk_daily_activity_sleep_minutes` CHECK(`daily_activity`.`sleep_minutes` <= 1440),
	CONSTRAINT `chk_daily_activity_heart_rate` CHECK(`daily_activity`.`avg_heart_rate` IS NULL OR `daily_activity`.`avg_heart_rate` BETWEEN 30 AND 250)
);
--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `daily_step_goal` int unsigned DEFAULT 10000 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `daily_calorie_goal` int unsigned DEFAULT 2200 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `weekly_workout_goal` tinyint unsigned DEFAULT 6 NOT NULL;--> statement-breakpoint
ALTER TABLE `workout_plans` ADD `estimated_minutes` smallint unsigned;--> statement-breakpoint
ALTER TABLE `daily_activity` ADD CONSTRAINT `fk_daily_activity_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;