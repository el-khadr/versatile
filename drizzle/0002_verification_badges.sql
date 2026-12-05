CREATE TABLE "badge" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"evidence_ref" text,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "badge_type_check" CHECK ("badge"."type" in ('identity', 'paid', 'hired', 'contributor')),
	CONSTRAINT "badge_status_check" CHECK ("badge"."status" in ('active', 'past', 'revoked'))
);
--> statement-breakpoint
ALTER TABLE "badge" ADD CONSTRAINT "badge_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "badge_user_status_idx" ON "badge" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "badge_one_active_per_type_idx" ON "badge" USING btree ("user_id","type") WHERE "badge"."status" = 'active';