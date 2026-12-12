DROP INDEX IF EXISTS `idx_order_transaction_provider`;--> statement-breakpoint
CREATE UNIQUE INDEX `uq_order_transaction_provider` ON `order` (`transaction_id`,`payment_provider`) WHERE `transaction_id` is not null;--> statement-breakpoint
CREATE INDEX `idx_order_payment_session_id` ON `order` (`payment_session_id`);--> statement-breakpoint
CREATE INDEX `idx_rate_limit_last_request` ON `rate_limit` (`last_request`);
