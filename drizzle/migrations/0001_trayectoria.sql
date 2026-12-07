CREATE TABLE "evidencia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"investigador_id" uuid NOT NULL,
	"registro_id" uuid,
	"nombre" varchar(200) NOT NULL,
	"tipo_mime" varchar(64) NOT NULL,
	"tamano" integer NOT NULL,
	"clase" varchar(32) DEFAULT 'Documento' NOT NULL,
	"contenido" "bytea" NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recordatorio" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"investigador_id" uuid NOT NULL,
	"registro_id" uuid,
	"titulo" varchar(200) NOT NULL,
	"nota" text,
	"fecha" date NOT NULL,
	"motivo" varchar(16),
	"completado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registro" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"investigador_id" uuid NOT NULL,
	"numero" integer NOT NULL,
	"tipo" varchar(16) NOT NULL,
	"titulo" varchar(500) NOT NULL,
	"anio" integer,
	"campos" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"reportado_en" timestamp with time zone,
	"cambiado_tras_reporte" boolean DEFAULT false NOT NULL,
	"origen" varchar(16) DEFAULT 'manual' NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registro_investigador_numero_unico" UNIQUE("investigador_id","numero")
);
--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_investigador_id_investigador_id_fk" FOREIGN KEY ("investigador_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_registro_id_registro_id_fk" FOREIGN KEY ("registro_id") REFERENCES "public"."registro"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_investigador_id_investigador_id_fk" FOREIGN KEY ("investigador_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_registro_id_registro_id_fk" FOREIGN KEY ("registro_id") REFERENCES "public"."registro"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registro" ADD CONSTRAINT "registro_investigador_id_investigador_id_fk" FOREIGN KEY ("investigador_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "evidencia_investigador_idx" ON "evidencia" USING btree ("investigador_id");--> statement-breakpoint
CREATE INDEX "evidencia_registro_idx" ON "evidencia" USING btree ("registro_id");--> statement-breakpoint
CREATE INDEX "recordatorio_investigador_idx" ON "recordatorio" USING btree ("investigador_id");--> statement-breakpoint
CREATE INDEX "registro_investigador_idx" ON "registro" USING btree ("investigador_id");