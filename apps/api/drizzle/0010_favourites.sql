CREATE TABLE "favourite_lines" (
	"user_id" uuid NOT NULL,
	"line_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourite_lines_user_id_line_id_pk" PRIMARY KEY("user_id","line_id")
);
--> statement-breakpoint
CREATE TABLE "favourite_stops" (
	"user_id" uuid NOT NULL,
	"stop_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourite_stops_user_id_stop_id_pk" PRIMARY KEY("user_id","stop_id")
);
--> statement-breakpoint
ALTER TABLE "favourite_lines" ADD CONSTRAINT "favourite_lines_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favourite_stops" ADD CONSTRAINT "favourite_stops_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;