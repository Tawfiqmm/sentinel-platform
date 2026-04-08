CREATE TABLE `conflict_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`acledId` varchar(64) NOT NULL,
	`eventDate` varchar(20) NOT NULL,
	`eventType` varchar(100) NOT NULL,
	`subEventType` varchar(100),
	`actor1` varchar(255),
	`country` varchar(100) NOT NULL,
	`location` varchar(255) NOT NULL,
	`lat` text NOT NULL,
	`lng` text NOT NULL,
	`notes` text,
	`fatalities` int NOT NULL DEFAULT 0,
	`fetchedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conflict_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `conflict_events_acledId_unique` UNIQUE(`acledId`)
);
--> statement-breakpoint
CREATE TABLE `flagged_headlines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`url` varchar(1000) NOT NULL,
	`title` text NOT NULL,
	`source` varchar(255),
	`topic` varchar(64),
	`flaggedAt` timestamp NOT NULL DEFAULT (now()),
	`flaggedBy` varchar(64),
	CONSTRAINT `flagged_headlines_id` PRIMARY KEY(`id`),
	CONSTRAINT `flagged_headlines_url_unique` UNIQUE(`url`)
);
--> statement-breakpoint
CREATE TABLE `newsletter_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`topics` json NOT NULL DEFAULT ('[]'),
	`frequency` enum('daily','weekly','breaking') NOT NULL DEFAULT 'daily',
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `newsletter_subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `newsletter_subscriptions_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `cached_tweets` ADD `isFlagged` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `cached_tweets` ADD `sourceTier` enum('tier1','tier2','tier3','unknown') DEFAULT 'unknown' NOT NULL;--> statement-breakpoint
ALTER TABLE `x_accounts` ADD `stance` enum('bullish','bearish','neutral','unknown') DEFAULT 'unknown' NOT NULL;