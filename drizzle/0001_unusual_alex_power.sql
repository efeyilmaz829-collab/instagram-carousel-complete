CREATE TABLE `carousels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`subject` text NOT NULL,
	`topic` text NOT NULL,
	`slides` json NOT NULL,
	`keywords` json,
	`sourceUrl` text,
	`status` enum('generated','uploaded','published','failed') NOT NULL DEFAULT 'generated',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `carousels_id` PRIMARY KEY(`id`)
);
