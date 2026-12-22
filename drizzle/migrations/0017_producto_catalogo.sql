CREATE TABLE "producto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"tipo" varchar(60) NOT NULL,
	"padre_id" uuid,
	"titulo" varchar(500) NOT NULL,
	"anio" smallint,
	"mes" smallint,
	"campos" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"reportado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "producto_propietario_id_unico" UNIQUE("propietario_id","id"),
	CONSTRAINT "producto_tipo_valido" CHECK ("producto"."tipo" ~ '^[a-z][a-z0-9_]*$'),
	CONSTRAINT "producto_titulo_no_vacio" CHECK (btrim("producto"."titulo") <> ''),
	CONSTRAINT "producto_anio_valido" CHECK ("producto"."anio" between 1900 and 2100),
	CONSTRAINT "producto_mes_valido" CHECK ("producto"."mes" between 1 and 12),
	CONSTRAINT "producto_padre_distinto" CHECK ("producto"."padre_id" <> "producto"."id"),
	CONSTRAINT "producto_campos_objeto" CHECK (jsonb_typeof("producto"."campos") = 'object' and octet_length("producto"."campos"::text) <= 100000)
);
--> statement-breakpoint
ALTER TABLE "evidencia" DROP CONSTRAINT "evidencia_un_registro";--> statement-breakpoint
ALTER TABLE "publicacion" DROP CONSTRAINT "publicacion_requeridos_por_tipo";--> statement-breakpoint
ALTER TABLE "recordatorio" DROP CONSTRAINT "recordatorio_un_solo_registro";--> statement-breakpoint
ALTER TABLE "evidencia" ADD COLUMN "producto_id" uuid;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD COLUMN "producto_id" uuid;--> statement-breakpoint
ALTER TABLE "producto" ADD CONSTRAINT "producto_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "producto" ADD CONSTRAINT "producto_padre_misma_cuenta_fk" FOREIGN KEY ("propietario_id","padre_id") REFERENCES "public"."producto"("propietario_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "producto_propietario_tipo_idx" ON "producto" USING btree ("propietario_id","tipo");--> statement-breakpoint
CREATE INDEX "producto_padre_idx" ON "producto" USING btree ("padre_id");--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_producto_id_producto_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."producto"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_producto_id_producto_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."producto"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_un_registro" CHECK (num_nonnulls("evidencia"."publicacion_id", "evidencia"."formacion_id", "evidencia"."experiencia_id", "evidencia"."proyecto_id", "evidencia"."idioma_id", "evidencia"."producto_id") = 1);--> statement-breakpoint
ALTER TABLE "publicacion" ADD CONSTRAINT "publicacion_requeridos_por_tipo" CHECK (case "publicacion"."tipo"
        when 'articulo' then "publicacion"."revista" is not null
        when 'libro' then "publicacion"."editorial" is not null
        when 'capitulo_libro' then "publicacion"."libro" is not null
        when 'investigacion' then true
        else false
      end);--> statement-breakpoint
ALTER TABLE "recordatorio" ADD CONSTRAINT "recordatorio_un_solo_registro" CHECK (num_nonnulls("recordatorio"."publicacion_id", "recordatorio"."formacion_id", "recordatorio"."experiencia_id", "recordatorio"."proyecto_id", "recordatorio"."idioma_id", "recordatorio"."producto_id") <= 1);