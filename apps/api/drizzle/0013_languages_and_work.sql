ALTER TABLE "saved_places" DROP CONSTRAINT "saved_places_kind_check";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_locale_check";--> statement-breakpoint
ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_kind_check" CHECK ("saved_places"."kind" in ('home', 'work', 'school', 'gym', 'other'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_locale_check" CHECK ("users"."locale" in ('en', 'bg', 'uk', 'de'));