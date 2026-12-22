CREATE TABLE "formacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"clase" varchar(20) NOT NULL,
	"nivel" varchar(100),
	"institucion" varchar(300) NOT NULL,
	"municipio" varchar(120),
	"programa" varchar(300),
	"titulo" varchar(300) NOT NULL,
	"intensidad_horaria" smallint,
	"fecha_inicio" varchar(7),
	"fecha_graduacion" varchar(7),
	"promedio" varchar(10),
	"tiempo_cursado" smallint,
	"unidad_tiempo" varchar(30),
	"palabras_clave" varchar(100)[],
	"areas_conocimiento" varchar(200)[],
	"sectores_aplicacion" varchar(200)[],
	"reportado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "formacion_clase_valida" CHECK ("formacion"."clase" in ('academica', 'complementaria')),
	CONSTRAINT "formacion_titulo_no_vacio" CHECK (btrim("formacion"."titulo") <> ''),
	CONSTRAINT "formacion_institucion_no_vacia" CHECK (btrim("formacion"."institucion") <> ''),
	CONSTRAINT "formacion_intensidad_valida" CHECK ("formacion"."intensidad_horaria" between 1 and 168),
	CONSTRAINT "formacion_tiempo_valido" CHECK ("formacion"."tiempo_cursado" > 0),
	CONSTRAINT "formacion_fecha_inicio_valida" CHECK ("formacion"."fecha_inicio" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "formacion_fecha_graduacion_valida" CHECK ("formacion"."fecha_graduacion" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "formacion_fechas_en_orden" CHECK ("formacion"."fecha_graduacion" >= "formacion"."fecha_inicio")
);
--> statement-breakpoint
ALTER TABLE "formacion" ADD CONSTRAINT "formacion_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "formacion_propietario_idx" ON "formacion" USING btree ("propietario_id");