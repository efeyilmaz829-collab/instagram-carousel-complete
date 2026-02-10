CREATE TABLE `feedbacks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`carouselId` int NOT NULL,
	`rating` int NOT NULL,
	`comment` text,
	`storytellingIssues` text,
	`copywritingIssues` text,
	`keywordIssues` text,
	`suggestions` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `feedbacks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `promptHistory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`version` int NOT NULL,
	`systemPrompt` text NOT NULL,
	`userPromptTemplate` text NOT NULL,
	`improvements` text,
	`basedOnFeedbacks` json,
	`avgRatingBefore` int,
	`avgRatingAfter` int,
	`isActive` enum('yes','no') NOT NULL DEFAULT 'no',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `promptHistory_id` PRIMARY KEY(`id`)
);
