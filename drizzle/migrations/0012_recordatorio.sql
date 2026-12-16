CREATE TABLE "recordatorio" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"titulo" varchar(200) NOT NULL,
	"fecha" date NOT NULL,
	"nota" varchar(1000),
	"publicacion_id" uuid,
	"formacion_id" uuid,
	"experiencia_id" uuid,
	"proyecto_id" uuid,
	"idioma_id" uuid,
	"completado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recordatorio_titulo_no_vacio" CHECK (btrim("recordatorio"."titulo") <> ''),
	CONSTRAINT "recordatorio_un_solo_registro" CHECK (num_nonnulls("recordatorio"."publicacion_id", "recordatorio"."formacion_id", "recordatorio"."experiencia_id", "recordatorio"."proyecto_id", "recordatorio"."idioma_id") <= 1)
);
--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_publicacion_id_publicacion_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicacion"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_formacion_id_formacion_id_fk" FOREIGN KEY ("formacion_id") REFERENCES "public"."formacion"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_experiencia_id_experiencia_id_fk" FOREIGN KEY ("experiencia_id") REFERENCES "public"."experiencia"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_proyecto_id_proyecto_id_fk" FOREIGN KEY ("proyecto_id") REFERENCES "public"."proyecto"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_idioma_id_idioma_id_fk" FOREIGN KEY ("idioma_id") REFERENCES "public"."idioma"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recordatorio_propietario_fecha_idx" ON "recordatorio" USING btree ("propietario_id","fecha");