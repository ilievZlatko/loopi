CREATE TABLE "transfers" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"sender_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"product_code" text NOT NULL,
	"ticket_count" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone,
	"claimed_by" uuid,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "transfers_code_hash_unique" UNIQUE("code_hash"),
	CONSTRAINT "transfers_count_check" CHECK ("transfers"."ticket_count" between 1 and 8)
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "transfer_id" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "shared_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_claimed_by_users_id_fk" FOREIGN KEY ("claimed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transfers_sender_id" ON "transfers" USING btree ("sender_id","created_at");--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_transfer_id_transfers_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "public"."transfers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tickets_transfer_id" ON "tickets" USING btree ("transfer_id");--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_shared_check" CHECK (("tickets"."transfer_id" is null) = ("tickets"."shared_until" is null));