CREATE TABLE IF NOT EXISTS "botsteam_admin_providers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider_id" varchar(64) NOT NULL,
  "label" text NOT NULL,
  "auth_type" varchar(32) DEFAULT 'api_key' NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "is_default" boolean DEFAULT false NOT NULL,
  "default_model" varchar(150),
  "key_vaults" text,
  "settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "accessed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "botsteam_admin_providers_provider_id_unique" UNIQUE("provider_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "botsteam_admin_providers_default_idx" ON "botsteam_admin_providers" ("is_default","enabled");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "botsteam_plans" (
  "id" varchar(32) PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "price_inr" integer DEFAULT 0 NOT NULL,
  "messages_per_month" integer NOT NULL,
  "agents_count" integer NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "accessed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "botsteam_customer_plans" (
  "user_id" text PRIMARY KEY NOT NULL,
  "plan_id" varchar(32) NOT NULL,
  "status" varchar(20) DEFAULT 'trial' NOT NULL,
  "trial_ends_at" timestamp with time zone,
  "current_period_start" timestamp with time zone,
  "current_period_end" timestamp with time zone,
  "accessed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "botsteam_customer_plans" ADD CONSTRAINT "botsteam_customer_plans_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "botsteam_customer_plans" ADD CONSTRAINT "botsteam_customer_plans_plan_id_botsteam_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."botsteam_plans"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "botsteam_customer_plans_status_idx" ON "botsteam_customer_plans" ("status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "botsteam_usage_monthly" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" text NOT NULL,
  "month" varchar(7) NOT NULL,
  "message_count" integer DEFAULT 0 NOT NULL,
  "ai_cost_usd" numeric(14,8) DEFAULT 0 NOT NULL,
  "input_tokens" integer DEFAULT 0 NOT NULL,
  "output_tokens" integer DEFAULT 0 NOT NULL,
  "accessed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "botsteam_usage_monthly_user_month_unique" UNIQUE("user_id","month")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "botsteam_usage_monthly" ADD CONSTRAINT "botsteam_usage_monthly_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "botsteam_usage_monthly_month_idx" ON "botsteam_usage_monthly" ("month");
--> statement-breakpoint
INSERT INTO "botsteam_plans" ("id","name","price_inr","messages_per_month","agents_count")
VALUES
 ('starter','Starter',999,1000,3),
 ('pro','Pro',2999,5000,10)
ON CONFLICT ("id") DO NOTHING;

--> statement-breakpoint
INSERT INTO "botsteam_customer_plans" ("user_id","plan_id","status","trial_ends_at")
SELECT "id",'starter','trial',now() + interval '7 days' FROM "users"
ON CONFLICT ("user_id") DO NOTHING;
