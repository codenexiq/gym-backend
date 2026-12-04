CREATE TABLE `users` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`email` varchar(255) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`full_name` varchar(150) NOT NULL,
	`phone` varchar(20),
	`date_of_birth` date,
	`gender` enum('male','female','other','prefer_not_to_say'),
	`avatar_url` varchar(500),
	`role` enum('member','trainer','admin') NOT NULL DEFAULT 'member',
	`status` enum('active','suspended','deleted') NOT NULL DEFAULT 'active',
	`email_verified_at` datetime,
	`last_login_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` datetime,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_users_email` UNIQUE(`email`),
	CONSTRAINT `uq_users_public_id` UNIQUE(`public_id`)
);
--> statement-breakpoint
CREATE TABLE `refresh_tokens` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`token_hash` char(64) NOT NULL,
	`device_name` varchar(100),
	`ip_address` varchar(45),
	`user_agent` varchar(255),
	`expires_at` datetime NOT NULL,
	`revoked_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `refresh_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_refresh_tokens_token_hash` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `password_reset_tokens` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`token_hash` char(64) NOT NULL,
	`expires_at` datetime NOT NULL,
	`used_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `password_reset_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_password_reset_tokens_token_hash` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `member_profiles` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`height_cm` decimal(5,2),
	`weight_kg` decimal(5,2),
	`fitness_goal` enum('lose_weight','build_muscle','improve_endurance','stay_fit','other'),
	`fitness_level` enum('beginner','intermediate','advanced'),
	`emergency_contact_name` varchar(150),
	`emergency_contact_phone` varchar(20),
	`medical_notes` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `member_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_member_profiles_user_id` UNIQUE(`user_id`),
	CONSTRAINT `chk_member_profiles_height` CHECK(`member_profiles`.`height_cm` IS NULL OR `member_profiles`.`height_cm` > 0),
	CONSTRAINT `chk_member_profiles_weight` CHECK(`member_profiles`.`weight_kg` IS NULL OR `member_profiles`.`weight_kg` > 0)
);
--> statement-breakpoint
CREATE TABLE `trainers` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`bio` text,
	`specialization` varchar(255),
	`years_experience` smallint unsigned NOT NULL DEFAULT 0,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trainers_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_trainers_user_id` UNIQUE(`user_id`)
);
--> statement-breakpoint
CREATE TABLE `membership_plans` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`description` text,
	`price` decimal(10,2) NOT NULL,
	`currency` char(3) NOT NULL DEFAULT 'PKR',
	`duration_days` smallint unsigned NOT NULL,
	`class_credits` int unsigned,
	`is_active` boolean NOT NULL DEFAULT true,
	`sort_order` smallint unsigned NOT NULL DEFAULT 0,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `membership_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_membership_plans_slug` UNIQUE(`slug`),
	CONSTRAINT `chk_membership_plans_price` CHECK(`membership_plans`.`price` >= 0),
	CONSTRAINT `chk_membership_plans_duration` CHECK(`membership_plans`.`duration_days` > 0)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`plan_id` bigint unsigned NOT NULL,
	`status` enum('pending','active','frozen','expired','cancelled') NOT NULL DEFAULT 'pending',
	`starts_on` date NOT NULL,
	`ends_on` date NOT NULL,
	`class_credits_remaining` int unsigned,
	`auto_renew` boolean NOT NULL DEFAULT false,
	`cancelled_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_memberships_public_id` UNIQUE(`public_id`),
	CONSTRAINT `chk_memberships_dates` CHECK(`memberships`.`ends_on` >= `memberships`.`starts_on`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`membership_id` bigint unsigned,
	`amount` decimal(10,2) NOT NULL,
	`currency` char(3) NOT NULL DEFAULT 'PKR',
	`method` enum('cash','card','bank_transfer','online') NOT NULL,
	`status` enum('pending','completed','failed','refunded') NOT NULL DEFAULT 'pending',
	`provider` varchar(50),
	`provider_reference` varchar(191),
	`paid_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_payments_public_id` UNIQUE(`public_id`),
	CONSTRAINT `uq_payments_provider_reference` UNIQUE(`provider`,`provider_reference`),
	CONSTRAINT `chk_payments_amount` CHECK(`payments`.`amount` > 0)
);
--> statement-breakpoint
CREATE TABLE `check_ins` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`checked_in_at` datetime NOT NULL,
	`checked_out_at` datetime,
	`method` enum('qr_code','manual') NOT NULL DEFAULT 'qr_code',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `check_ins_id` PRIMARY KEY(`id`),
	CONSTRAINT `chk_check_ins_times` CHECK(`check_ins`.`checked_out_at` IS NULL OR `check_ins`.`checked_out_at` >= `check_ins`.`checked_in_at`)
);
--> statement-breakpoint
CREATE TABLE `class_types` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`description` text,
	`difficulty` enum('beginner','intermediate','advanced','all_levels') NOT NULL DEFAULT 'all_levels',
	`duration_minutes` smallint unsigned NOT NULL,
	`image_url` varchar(500),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `class_types_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_class_types_slug` UNIQUE(`slug`),
	CONSTRAINT `chk_class_types_duration` CHECK(`class_types`.`duration_minutes` > 0)
);
--> statement-breakpoint
CREATE TABLE `class_sessions` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`class_type_id` bigint unsigned NOT NULL,
	`trainer_id` bigint unsigned,
	`starts_at` datetime NOT NULL,
	`ends_at` datetime NOT NULL,
	`capacity` smallint unsigned NOT NULL,
	`location` varchar(100),
	`status` enum('scheduled','cancelled','completed') NOT NULL DEFAULT 'scheduled',
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `class_sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_class_sessions_public_id` UNIQUE(`public_id`),
	CONSTRAINT `chk_class_sessions_times` CHECK(`class_sessions`.`ends_at` > `class_sessions`.`starts_at`),
	CONSTRAINT `chk_class_sessions_capacity` CHECK(`class_sessions`.`capacity` > 0)
);
--> statement-breakpoint
CREATE TABLE `class_bookings` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`class_session_id` bigint unsigned NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`status` enum('booked','cancelled','attended','no_show') NOT NULL DEFAULT 'booked',
	`cancelled_at` datetime,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `class_bookings_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_class_bookings_session_user` UNIQUE(`class_session_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`slug` varchar(140) NOT NULL,
	`description` text,
	`muscle_group` enum('chest','back','shoulders','biceps','triceps','forearms','core','glutes','quadriceps','hamstrings','calves','full_body','cardio') NOT NULL,
	`equipment` varchar(100),
	`difficulty` enum('beginner','intermediate','advanced','all_levels') NOT NULL DEFAULT 'all_levels',
	`image_url` varchar(500),
	`video_url` varchar(500),
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `exercises_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_exercises_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `workout_plans` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`level` enum('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
	`owner_user_id` bigint unsigned,
	`created_by_user_id` bigint unsigned,
	`is_public` boolean NOT NULL DEFAULT false,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	`deleted_at` datetime,
	CONSTRAINT `workout_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_workout_plans_public_id` UNIQUE(`public_id`)
);
--> statement-breakpoint
CREATE TABLE `workout_plan_exercises` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`workout_plan_id` bigint unsigned NOT NULL,
	`exercise_id` bigint unsigned NOT NULL,
	`day_of_week` tinyint unsigned,
	`position` smallint unsigned NOT NULL,
	`sets` tinyint unsigned,
	`reps` varchar(20),
	`duration_seconds` smallint unsigned,
	`rest_seconds` smallint unsigned,
	`notes` varchar(255),
	CONSTRAINT `workout_plan_exercises_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_workout_plan_exercises_plan_day_position` UNIQUE(`workout_plan_id`,`day_of_week`,`position`),
	CONSTRAINT `chk_workout_plan_exercises_day` CHECK(`workout_plan_exercises`.`day_of_week` IS NULL OR `workout_plan_exercises`.`day_of_week` BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE `workout_logs` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`public_id` char(36) NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`workout_plan_id` bigint unsigned,
	`started_at` datetime NOT NULL,
	`ended_at` datetime,
	`notes` text,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workout_logs_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_workout_logs_public_id` UNIQUE(`public_id`),
	CONSTRAINT `chk_workout_logs_times` CHECK(`workout_logs`.`ended_at` IS NULL OR `workout_logs`.`ended_at` >= `workout_logs`.`started_at`)
);
--> statement-breakpoint
CREATE TABLE `workout_log_sets` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`workout_log_id` bigint unsigned NOT NULL,
	`exercise_id` bigint unsigned NOT NULL,
	`set_number` tinyint unsigned NOT NULL,
	`reps` smallint unsigned,
	`weight_kg` decimal(6,2),
	`duration_seconds` int unsigned,
	`distance_meters` int unsigned,
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `workout_log_sets_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_workout_log_sets_log_exercise_set` UNIQUE(`workout_log_id`,`exercise_id`,`set_number`),
	CONSTRAINT `chk_workout_log_sets_weight` CHECK(`workout_log_sets`.`weight_kg` IS NULL OR `workout_log_sets`.`weight_kg` >= 0)
);
--> statement-breakpoint
CREATE TABLE `body_measurements` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`user_id` bigint unsigned NOT NULL,
	`measured_on` date NOT NULL,
	`weight_kg` decimal(5,2),
	`body_fat_percent` decimal(4,1),
	`chest_cm` decimal(5,1),
	`waist_cm` decimal(5,1),
	`hips_cm` decimal(5,1),
	`arm_cm` decimal(5,1),
	`thigh_cm` decimal(5,1),
	`created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `body_measurements_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_body_measurements_user_measured_on` UNIQUE(`user_id`,`measured_on`),
	CONSTRAINT `chk_body_measurements_body_fat` CHECK(`body_measurements`.`body_fat_percent` IS NULL OR `body_measurements`.`body_fat_percent` BETWEEN 0 AND 100)
);
--> statement-breakpoint
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `fk_refresh_tokens_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `fk_password_reset_tokens_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `member_profiles` ADD CONSTRAINT `fk_member_profiles_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `trainers` ADD CONSTRAINT `fk_trainers_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `memberships` ADD CONSTRAINT `fk_memberships_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `memberships` ADD CONSTRAINT `fk_memberships_plan_id` FOREIGN KEY (`plan_id`) REFERENCES `membership_plans`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `fk_payments_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `payments` ADD CONSTRAINT `fk_payments_membership_id` FOREIGN KEY (`membership_id`) REFERENCES `memberships`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `check_ins` ADD CONSTRAINT `fk_check_ins_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_sessions` ADD CONSTRAINT `fk_class_sessions_class_type_id` FOREIGN KEY (`class_type_id`) REFERENCES `class_types`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_sessions` ADD CONSTRAINT `fk_class_sessions_trainer_id` FOREIGN KEY (`trainer_id`) REFERENCES `trainers`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_bookings` ADD CONSTRAINT `fk_class_bookings_class_session_id` FOREIGN KEY (`class_session_id`) REFERENCES `class_sessions`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `class_bookings` ADD CONSTRAINT `fk_class_bookings_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_plans` ADD CONSTRAINT `fk_workout_plans_owner_user_id` FOREIGN KEY (`owner_user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_plans` ADD CONSTRAINT `fk_workout_plans_created_by_user_id` FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_plan_exercises` ADD CONSTRAINT `fk_workout_plan_exercises_workout_plan_id` FOREIGN KEY (`workout_plan_id`) REFERENCES `workout_plans`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_plan_exercises` ADD CONSTRAINT `fk_workout_plan_exercises_exercise_id` FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_logs` ADD CONSTRAINT `fk_workout_logs_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_logs` ADD CONSTRAINT `fk_workout_logs_workout_plan_id` FOREIGN KEY (`workout_plan_id`) REFERENCES `workout_plans`(`id`) ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_log_sets` ADD CONSTRAINT `fk_workout_log_sets_workout_log_id` FOREIGN KEY (`workout_log_id`) REFERENCES `workout_logs`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `workout_log_sets` ADD CONSTRAINT `fk_workout_log_sets_exercise_id` FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `body_measurements` ADD CONSTRAINT `fk_body_measurements_user_id` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_users_phone` ON `users` (`phone`);--> statement-breakpoint
CREATE INDEX `idx_users_role_status` ON `users` (`role`,`status`);--> statement-breakpoint
CREATE INDEX `idx_users_created_at` ON `users` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_user_id` ON `refresh_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_refresh_tokens_expires_at` ON `refresh_tokens` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_password_reset_tokens_user_id` ON `password_reset_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_password_reset_tokens_expires_at` ON `password_reset_tokens` (`expires_at`);--> statement-breakpoint
CREATE INDEX `idx_trainers_is_active` ON `trainers` (`is_active`);--> statement-breakpoint
CREATE INDEX `idx_membership_plans_active_sort` ON `membership_plans` (`is_active`,`sort_order`);--> statement-breakpoint
CREATE INDEX `idx_memberships_user_status` ON `memberships` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_memberships_plan_id` ON `memberships` (`plan_id`);--> statement-breakpoint
CREATE INDEX `idx_memberships_status_ends_on` ON `memberships` (`status`,`ends_on`);--> statement-breakpoint
CREATE INDEX `idx_payments_user_created` ON `payments` (`user_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_payments_membership_id` ON `payments` (`membership_id`);--> statement-breakpoint
CREATE INDEX `idx_payments_status_created` ON `payments` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_check_ins_user_checked_in` ON `check_ins` (`user_id`,`checked_in_at`);--> statement-breakpoint
CREATE INDEX `idx_check_ins_checked_in_at` ON `check_ins` (`checked_in_at`);--> statement-breakpoint
CREATE INDEX `idx_class_types_is_active` ON `class_types` (`is_active`);--> statement-breakpoint
CREATE INDEX `idx_class_sessions_status_starts` ON `class_sessions` (`status`,`starts_at`);--> statement-breakpoint
CREATE INDEX `idx_class_sessions_type_starts` ON `class_sessions` (`class_type_id`,`starts_at`);--> statement-breakpoint
CREATE INDEX `idx_class_sessions_trainer_starts` ON `class_sessions` (`trainer_id`,`starts_at`);--> statement-breakpoint
CREATE INDEX `idx_class_bookings_user_status` ON `class_bookings` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_class_bookings_session_status` ON `class_bookings` (`class_session_id`,`status`);--> statement-breakpoint
CREATE INDEX `idx_exercises_muscle_group_active` ON `exercises` (`muscle_group`,`is_active`);--> statement-breakpoint
CREATE INDEX `idx_exercises_name` ON `exercises` (`name`);--> statement-breakpoint
CREATE INDEX `idx_workout_plans_owner_user_id` ON `workout_plans` (`owner_user_id`);--> statement-breakpoint
CREATE INDEX `idx_workout_plans_created_by_user_id` ON `workout_plans` (`created_by_user_id`);--> statement-breakpoint
CREATE INDEX `idx_workout_plans_public_level` ON `workout_plans` (`is_public`,`level`);--> statement-breakpoint
CREATE INDEX `idx_workout_plan_exercises_exercise_id` ON `workout_plan_exercises` (`exercise_id`);--> statement-breakpoint
CREATE INDEX `idx_workout_logs_user_started` ON `workout_logs` (`user_id`,`started_at`);--> statement-breakpoint
CREATE INDEX `idx_workout_logs_workout_plan_id` ON `workout_logs` (`workout_plan_id`);--> statement-breakpoint
CREATE INDEX `idx_workout_log_sets_exercise_id` ON `workout_log_sets` (`exercise_id`);