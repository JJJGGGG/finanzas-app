PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_deletemes` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`title` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_deletemes`(`id`, `title`) SELECT `id`, `title` FROM `deletemes`;--> statement-breakpoint
DROP TABLE `deletemes`;--> statement-breakpoint
ALTER TABLE `__new_deletemes` RENAME TO `deletemes`;--> statement-breakpoint
PRAGMA foreign_keys=ON;