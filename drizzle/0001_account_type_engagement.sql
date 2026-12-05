CREATE TABLE "card_like" (
	"user_id" text NOT NULL,
	"card_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "card_like_user_id_card_id_pk" PRIMARY KEY("user_id","card_id")
);
--> statement-breakpoint
CREATE TABLE "coffee_invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"sender_id" text NOT NULL,
	"card_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "account_type" text DEFAULT 'viewer' NOT NULL;--> statement-breakpoint
ALTER TABLE "card_like" ADD CONSTRAINT "card_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coffee_invitation" ADD CONSTRAINT "coffee_invitation_sender_id_user_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_like_user_created_idx" ON "card_like" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "coffee_invitation_sender_card_idx" ON "coffee_invitation" USING btree ("sender_id","card_id");--> statement-breakpoint
CREATE INDEX "coffee_invitation_sender_created_idx" ON "coffee_invitation" USING btree ("sender_id","created_at");--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_account_type_check" CHECK ("profile"."account_type" in ('viewer', 'talent', 'business'));