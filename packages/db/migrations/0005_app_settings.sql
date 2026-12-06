-- Global key/value settings editable from the admin panel.
-- Used by the "allow signup" switch: values here win over env vars, and are
-- read on every request so a toggle takes effect immediately (no redeploy).
CREATE TABLE IF NOT EXISTS `app_settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_by` text,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
