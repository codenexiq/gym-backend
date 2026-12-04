CREATE TABLE `steps_hourly` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`activity_date` date NOT NULL,
	`hour` tinyint unsigned NOT NULL,
	`steps` int unsigned NOT NULL DEFAULT 0,
	CONSTRAINT `steps_hourly_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_steps_hourly_user_date_hour` UNIQUE(`user_id`,`activity_date`,`hour`),
	CONSTRAINT `chk_steps_hourly_hour` CHECK(`steps_hourly`.`hour` <= 23)
);
--> statement-breakpoint
CREATE TABLE `water_logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`log_date` date NOT NULL,
	`logged_at` datetime NOT NULL,
	`amount_ml` smallint unsigned NOT NULL,
	`drink_name` varchar(50) NOT NULL DEFAULT 'Water',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `water_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `chk_water_logs_amount` CHECK(`water_logs`.`amount_ml` BETWEEN 1 AND 2000)
);
--> statement-breakpoint
CREATE TABLE `meal_logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`meal_date` date NOT NULL,
	`meal_type` enum('breakfast','lunch','dinner','snack') NOT NULL,
	`name` varchar(150) NOT NULL,
	`calories` smallint unsigned NOT NULL,
	`protein_g` decimal(6,1) NOT NULL DEFAULT '0',
	`carbs_g` decimal(6,1) NOT NULL DEFAULT '0',
	`fat_g` decimal(6,1) NOT NULL DEFAULT '0',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meal_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `chk_meal_logs_calories` CHECK(`meal_logs`.`calories` <= 10000)
);
--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `daily_intake_goal` int unsigned DEFAULT 2600 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `protein_goal_g` smallint unsigned DEFAULT 150 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `carbs_goal_g` smallint unsigned DEFAULT 260 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `fat_goal_g` smallint unsigned DEFAULT 70 NOT NULL;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD `daily_water_goal_ml` int unsigned DEFAULT 2500 NOT NULL;--> statement-breakpoint
ALTER TABLE `steps_hourly` ADD CONSTRAINT `fk_steps_hourly_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `water_logs` ADD CONSTRAINT `fk_water_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `meal_logs` ADD CONSTRAINT `fk_meal_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_water_logs_user_date_time` ON `water_logs` (`user_id`,`log_date`,`logged_at`);--> statement-breakpoint
CREATE INDEX `idx_meal_logs_user_date` ON `meal_logs` (`user_id`,`meal_date`);