CREATE TABLE `favorite_workouts` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`workout_plan_id` bigint unsigned NOT NULL,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `favorite_workouts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_favorite_workouts_user_plan` UNIQUE(`user_id`,`workout_plan_id`)
);
--> statement-breakpoint
CREATE TABLE `articles` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`tag` varchar(40) NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text NOT NULL,
	`image_url` varchar(500),
	`author_name` varchar(100) NOT NULL,
	`author_avatar_url` varchar(500),
	`published_at` datetime NOT NULL,
	`is_published` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `articles_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_articles_public_id` UNIQUE(`public_id`)
);
--> statement-breakpoint
ALTER TABLE `workout_plans` ADD `image_url` varchar(500);--> statement-breakpoint
ALTER TABLE `favorite_workouts` ADD CONSTRAINT `fk_favorite_workouts_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `favorite_workouts` ADD CONSTRAINT `fk_favorite_workouts_workout_plan_id` FOREIGN KEY (`workout_plan_id`) REFERENCES `workout_plans`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_favorite_workouts_workout_plan_id` ON `favorite_workouts` (`workout_plan_id`);--> statement-breakpoint
CREATE INDEX `idx_articles_published` ON `articles` (`is_published`,`published_at`);