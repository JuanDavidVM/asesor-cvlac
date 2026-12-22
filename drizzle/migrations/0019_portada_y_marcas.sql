CREATE TABLE "destacado" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"publicado_por" uuid,
	"clase" varchar(16) NOT NULL,
	"titulo" varchar(160) NOT NULL,
	"lugar" varchar(120),
	"fecha" date NOT NULL,
	"descripcion" varchar(500),
	"autores" varchar(300),
	"enlace" varchar(500),
	"imagen" "bytea",
	"ancho" integer,
	"alto" integer,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "linea_investigacion" ADD COLUMN "reportado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD COLUMN "motivo" varchar(16);--> statement-breakpoint
ALTER TABLE "destacado" ADD CONSTRAINT "destacado_publicado_por_investigador_id_fk" FOREIGN KEY ("publicado_por") REFERENCES "public"."investigador"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "destacado_creado_idx" ON "destacado" USING btree ("creado_en");--> statement-breakpoint
CREATE INDEX "destacado_publicado_por_idx" ON "destacado" USING btree ("publicado_por");--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_motivo_valido" CHECK ("recordatorio"."motivo" in ('soporte', 'campos', 'reporte'));