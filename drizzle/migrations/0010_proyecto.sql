CREATE TABLE "proyecto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"tipo" varchar(40),
	"titulo" varchar(500) NOT NULL,
	"fecha_inicio" varchar(7),
	"fecha_fin" varchar(7),
	"participacion" varchar(100),
	"codigo" varchar(100),
	"financiacion" varchar(20),
	"fuente_financiacion" varchar(20),
	"tipo_participacion_institucion" varchar(100),
	"institucion" varchar(300),
	"acto_numero" varchar(100),
	"acto_fecha" date,
	"valor" bigint,
	"resumen" varchar(4000),
	"reportado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "proyecto_titulo_no_vacio" CHECK (btrim("proyecto"."titulo") <> ''),
	CONSTRAINT "proyecto_tipo_valido" CHECK ("proyecto"."tipo" in ('investigacion_desarrollo', 'investigacion_desarrollo_innovacion', 'extension_responsabilidad_social', 'investigacion_creacion')),
	CONSTRAINT "proyecto_financiacion_valida" CHECK ("proyecto"."financiacion" in ('financiado', 'solidario')),
	CONSTRAINT "proyecto_fuente_valida" CHECK ("proyecto"."fuente_financiacion" in ('interna', 'externa')),
	CONSTRAINT "proyecto_fecha_inicio_valida" CHECK ("proyecto"."fecha_inicio" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "proyecto_fecha_fin_valida" CHECK ("proyecto"."fecha_fin" ~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])$'),
	CONSTRAINT "proyecto_fechas_en_orden" CHECK ("proyecto"."fecha_fin" >= "proyecto"."fecha_inicio"),
	CONSTRAINT "proyecto_valor_valido" CHECK ("proyecto"."valor" >= 0)
);
--> statement-breakpoint
ALTER TABLE "proyecto" ADD CONSTRAINT "proyecto_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "proyecto_propietario_idx" ON "proyecto" USING btree ("propietario_id");