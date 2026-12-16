CREATE TABLE `sync_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `dose_logs` ADD `updated_at` text DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL;--> statement-breakpoint
ALTER TABLE `dose_logs` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `dose_logs` ADD `dirty` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `medications` ADD `updated_at` text DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL;--> statement-breakpoint
ALTER TABLE `medications` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `medications` ADD `dirty` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `schedules` ADD `updated_at` text DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL;--> statement-breakpoint
ALTER TABLE `schedules` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `schedules` ADD `dirty` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `water_logs` ADD `updated_at` text DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL;--> statement-breakpoint
ALTER TABLE `water_logs` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `water_logs` ADD `dirty` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `water_settings` ADD `updated_at` text DEFAULT '1970-01-01T00:00:00.000Z' NOT NULL;--> statement-breakpoint
ALTER TABLE `water_settings` ADD `deleted_at` text;--> statement-breakpoint
ALTER TABLE `water_settings` ADD `dirty` integer DEFAULT true NOT NULL;