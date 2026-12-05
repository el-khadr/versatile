CREATE TABLE "proof" (
	"id" text PRIMARY KEY NOT NULL,
	"card_id" text NOT NULL,
	"position" integer NOT NULL,
	"kind" text DEFAULT 'image' NOT NULL,
	"asset_key" text NOT NULL,
	"alt" text DEFAULT '' NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proof_kind_check" CHECK ("proof"."kind" in ('image')),
	CONSTRAINT "proof_position_check" CHECK ("proof"."position" between 0 and 5),
	CONSTRAINT "proof_alt_check" CHECK (char_length("proof"."alt") <= 200)
);
--> statement-breakpoint
CREATE TABLE "showcase_card" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"skill" text NOT NULL,
	"headline" text NOT NULL,
	"open_to_coffee" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "showcase_card_skill_check" CHECK ("showcase_card"."skill" in ('software', 'design', 'motion', 'photography', 'video', 'audio', 'music', 'writing', 'crafts', 'engineering')),
	CONSTRAINT "showcase_card_headline_check" CHECK (char_length("showcase_card"."headline") between 1 and 140)
);
--> statement-breakpoint
CREATE TABLE "upload" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"raw_key" text NOT NULL,
	"content_type" text NOT NULL,
	"size" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"asset_key" text,
	"width" integer,
	"height" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "upload_raw_key_unique" UNIQUE("raw_key"),
	CONSTRAINT "upload_status_check" CHECK ("upload"."status" in ('pending', 'ready', 'attached'))
);
--> statement-breakpoint
ALTER TABLE "proof" ADD CONSTRAINT "proof_card_id_showcase_card_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."showcase_card"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "showcase_card" ADD CONSTRAINT "showcase_card_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "upload" ADD CONSTRAINT "upload_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "proof_card_position_idx" ON "proof" USING btree ("card_id","position");--> statement-breakpoint
CREATE INDEX "showcase_card_created_idx" ON "showcase_card" USING btree ("created_at" DESC NULLS LAST,"id" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "showcase_card_owner_created_idx" ON "showcase_card" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "upload_user_created_idx" ON "upload" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "upload_status_created_idx" ON "upload" USING btree ("status","created_at");