ALTER TABLE "recordatorio" ADD COLUMN "aviso_dias" smallint;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD COLUMN "avisado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_aviso_valido" CHECK ("recordatorio"."aviso_dias" in (0, 1, 3, 7));