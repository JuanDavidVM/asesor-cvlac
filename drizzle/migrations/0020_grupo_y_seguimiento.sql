ALTER TABLE "investigador" ADD COLUMN "grupo" varchar(200);--> statement-breakpoint
ALTER TABLE "investigador" ADD COLUMN "comparte_avance_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "investigador" ADD COLUMN "recordado_en" timestamp with time zone;