DROP INDEX "saved_places_user_idx";--> statement-breakpoint
ALTER TABLE "saved_places" DROP CONSTRAINT "saved_places_pkey";--> statement-breakpoint
ALTER TABLE "saved_places" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_user_id_id_pk" PRIMARY KEY("user_id","id");--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD COLUMN "used_at" timestamp with time zone;