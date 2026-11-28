PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_movements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`amount` integer NOT NULL,
	`type` text NOT NULL,
	`date` text NOT NULL
);
--> statement-breakpoint
-- Every saved movement is an expense (the app records only expenses so far), stored negative.
INSERT INTO `__new_movements`("id", "name", "category", "amount", "type", "date") SELECT "id", "name", "category", CAST(abs(round("amount")) AS INTEGER), 'expense', "date" FROM `movements`;--> statement-breakpoint
DROP TABLE `movements`;--> statement-breakpoint
ALTER TABLE `__new_movements` RENAME TO `movements`;--> statement-breakpoint
PRAGMA foreign_keys=ON;