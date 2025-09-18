ALTER TABLE "organizations" RENAME COLUMN "org_id" TO "id";--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "contact_name" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "contact_email" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "contact_phone" SET DATA TYPE varchar(20);--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "address_line_1" varchar(256) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "postal_code" varchar(10) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "city" varchar(256) NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
CREATE INDEX "organizations_name_idx" ON "organizations" USING btree ("name");--> statement-breakpoint
CREATE INDEX "organizations_email_idx" ON "organizations" USING btree ("contact_email");--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "contact";--> statement-breakpoint
ALTER TABLE "organizations" DROP COLUMN "epci";--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_name_unique" UNIQUE("name");