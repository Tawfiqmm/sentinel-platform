CREATE TABLE `cached_tweets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tweetId` varchar(64) NOT NULL,
	`username` varchar(100) NOT NULL,
	`displayName` varchar(255),
	`profileImageUrl` varchar(500),
	`text` text NOT NULL,
	`createdAt` timestamp NOT NULL,
	`likeCount` int NOT NULL DEFAULT 0,
	`retweetCount` int NOT NULL DEFAULT 0,
	`replyCount` int NOT NULL DEFAULT 0,
	`impressionCount` int NOT NULL DEFAULT 0,
	`mediaUrl` varchar(500),
	`tweetUrl` varchar(500) NOT NULL,
	`fetchedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cached_tweets_id` PRIMARY KEY(`id`),
	CONSTRAINT `cached_tweets_tweetId_unique` UNIQUE(`tweetId`)
);
--> statement-breakpoint
CREATE TABLE `x_fetch_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(100) NOT NULL,
	`lastFetchedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `x_fetch_log_id` PRIMARY KEY(`id`),
	CONSTRAINT `x_fetch_log_username_unique` UNIQUE(`username`)
);
