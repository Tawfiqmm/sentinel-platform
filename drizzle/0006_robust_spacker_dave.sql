ALTER TABLE `strategos_analyses` ADD `isClosed` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `strategos_analyses` ADD `closedAt` timestamp;--> statement-breakpoint
ALTER TABLE `strategos_analyses` ADD `predictedProbability` int;--> statement-breakpoint
ALTER TABLE `strategos_analyses` ADD `actualOutcome` varchar(500);--> statement-breakpoint
ALTER TABLE `strategos_analyses` ADD `calibrationScore` int;