CREATE TABLE "enlace_academico" (
	"investigador_id" uuid NOT NULL,
	"tipo" varchar(30) NOT NULL,
	"url" varchar(2048) NOT NULL,
	CONSTRAINT "enlace_academico_investigador_id_tipo_pk" PRIMARY KEY("investigador_id","tipo"),
	CONSTRAINT "enlace_academico_url_web" CHECK ("enlace_academico"."url" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "linea_investigacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"nombre" varchar(300) NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"objeto" varchar(2000) NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "linea_investigacion_nombre_no_vacio" CHECK (btrim("linea_investigacion"."nombre") <> ''),
	CONSTRAINT "linea_investigacion_objeto_no_vacio" CHECK (btrim("linea_investigacion"."objeto") <> '')
);
--> statement-breakpoint
ALTER TABLE "investigador" ADD COLUMN "nombre_citaciones" varchar(200);--> statement-breakpoint
ALTER TABLE "investigador" ADD COLUMN "areas_conocimiento" varchar(200)[];--> statement-breakpoint
ALTER TABLE "enlace_academico" ADD CONSTRAINT "enlace_academico_investigador_id_investigador_id_fk" FOREIGN KEY ("investigador_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linea_investigacion" ADD CONSTRAINT "linea_investigacion_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "linea_investigacion_propietario_idx" ON "linea_investigacion" USING btree ("propietario_id");