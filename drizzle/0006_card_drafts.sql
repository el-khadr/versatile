ALTER TABLE "showcase_card" DROP CONSTRAINT "showcase_card_headline_check";--> statement-breakpoint
ALTER TABLE "showcase_card" ADD COLUMN "status" text DEFAULT 'published' NOT NULL;--> statement-breakpoint
CREATE INDEX "showcase_card_status_created_idx" ON "showcase_card" USING btree ("status","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "showcase_card" ADD CONSTRAINT "showcase_card_status_check" CHECK ("showcase_card"."status" in ('draft', 'published'));--> statement-breakpoint
ALTER TABLE "showcase_card" ADD CONSTRAINT "showcase_card_headline_check" CHECK (("showcase_card"."status" = 'draft' and char_length("showcase_card"."headline") <= 140) or char_length("showcase_card"."headline") between 1 and 140);