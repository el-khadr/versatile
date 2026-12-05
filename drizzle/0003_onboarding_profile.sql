ALTER TABLE "profile" ADD COLUMN "skill" text;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "organization" text;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "onboarding_stage" text DEFAULT 'type' NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_skill_check" CHECK ("profile"."skill" is null or "profile"."skill" in ('software', 'design', 'motion', 'photography', 'video', 'audio', 'music', 'writing', 'crafts', 'engineering'));--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_onboarding_stage_check" CHECK ("profile"."onboarding_stage" in ('type', 'identity', 'focus', 'done'));