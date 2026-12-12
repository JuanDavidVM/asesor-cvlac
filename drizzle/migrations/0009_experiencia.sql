CREATE TABLE "experiencia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"institucion" varchar(300) NOT NULL,
	"fecha_inicio" varchar(7),
	"fecha_fin" varchar(7),
	"dedicacion_horas" smallint,
	"dedicacion_unidad" varchar(30),
	"es_actual" boolean DEFAULT false NOT NULL,
	"informacion_adicional" varchar(4000),
	"reportado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiencia_institucion_no_vacia" CHECK (btrim("experiencia"."institucion") <> ''),
	CONSTRAINT "experiencia_horas_validas" CHECK ("experiencia"."dedicacion_horas" between 1 and 999),
	CONSTRAINT "experiencia_fecha_inicio_valida" CHECK ("experiencia"."fecha_inicio" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "experiencia_fecha_fin_valida" CHECK ("experiencia"."fecha_fin" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "experiencia_fechas_en_orden" CHECK ("experiencia"."fecha_fin" >= "experiencia"."fecha_inicio"),
	CONSTRAINT "experiencia_actual_sin_fin" CHECK (not ("experiencia"."es_actual" and "experiencia"."fecha_fin" is not null))
);
--> statement-breakpoint
ALTER TABLE "experiencia" ADD CONSTRAINT "experiencia_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "experiencia_propietario_idx" ON "experiencia" USING btree ("propietario_id");