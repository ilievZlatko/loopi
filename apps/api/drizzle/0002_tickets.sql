CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_code" text NOT NULL,
	"riders" integer NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"total_cents" integer NOT NULL,
	"activate_now" boolean NOT NULL,
	"status" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"payment_provider" text NOT NULL,
	"payment_reference" text,
	"payment_label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "orders_user_idempotency_key" UNIQUE("user_id","idempotency_key"),
	CONSTRAINT "orders_riders_check" CHECK ("orders"."riders" between 1 and 8),
	CONSTRAINT "orders_status_check" CHECK ("orders"."status" in ('pending', 'paid', 'declined'))
);
--> statement-breakpoint
CREATE TABLE "ticket_products" (
	"code" text PRIMARY KEY NOT NULL,
	"duration_minutes" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"group_allowed" boolean NOT NULL,
	"shareable" boolean NOT NULL,
	"sort_order" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "ticket_products_duration_check" CHECK ("ticket_products"."duration_minutes" > 0),
	CONSTRAINT "ticket_products_price_check" CHECK ("ticket_products"."price_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7() NOT NULL,
	"owner_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"product_code" text NOT NULL,
	"duration_minutes" integer NOT NULL,
	"personal" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_until" timestamp with time zone NOT NULL,
	"activated_at" timestamp with time zone,
	"valid_until" timestamp with time zone,
	CONSTRAINT "tickets_activation_check" CHECK (("tickets"."activated_at" is null) = ("tickets"."valid_until" is null))
);
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_product_code_ticket_products_code_fk" FOREIGN KEY ("product_code") REFERENCES "public"."ticket_products"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_user_id" ON "orders" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "tickets_owner_id" ON "tickets" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "tickets_order_id" ON "tickets" USING btree ("order_id");