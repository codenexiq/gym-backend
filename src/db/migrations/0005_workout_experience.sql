ALTER TABLE `exercises` ADD `secondary_muscles` varchar(120);--> statement-breakpoint
ALTER TABLE `exercises` ADD `instructions` text;--> statement-breakpoint
ALTER TABLE `exercises` ADD `tip` varchar(255);--> statement-breakpoint
ALTER TABLE `workout_plans` ADD `category` enum('strength','hiit','cardio','mobility','yoga') DEFAULT 'strength' NOT NULL;--> statement-breakpoint
ALTER TABLE `workout_plans` ADD `estimated_calories` smallint unsigned;--> statement-breakpoint
ALTER TABLE `workout_plan_exercises` ADD `weight_kg` decimal(6,2);--> statement-breakpoint
ALTER TABLE `workout_logs` ADD `rating` tinyint unsigned;--> statement-breakpoint
ALTER TABLE `workout_logs` ADD CONSTRAINT `chk_workout_logs_rating` CHECK (`workout_logs`.`rating` IS NULL OR `workout_logs`.`rating` BETWEEN 1 AND 5);--> statement-breakpoint
CREATE INDEX `idx_workout_plans_category_level` ON `workout_plans` (`category`,`level`);