CREATE TABLE `app_settings` (
	`key` varchar(100) NOT NULL,
	`value` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_settings_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `strategos_analyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`topic` varchar(255) NOT NULL,
	`confidence` enum('HIGH','MEDIUM','LOW') NOT NULL DEFAULT 'MEDIUM',
	`effectiveWindowDays` int NOT NULL DEFAULT 14,
	`isActive` boolean NOT NULL DEFAULT false,
	`jsonPayload` json NOT NULL,
	`markdownFull` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `strategos_analyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `newsletter_subscriptions` MODIFY COLUMN `frequency` enum('daily','twice_weekly','weekly','off') NOT NULL DEFAULT 'off';--> statement-breakpoint
ALTER TABLE `x_accounts` MODIFY COLUMN `stance` enum('neutral','institutional','pro-narrative','official') NOT NULL DEFAULT 'neutral';--> statement-breakpoint
ALTER TABLE `flagged_headlines` ADD `analysisTag` varchar(100);