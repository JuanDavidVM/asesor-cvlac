CREATE TABLE "evidencia" (
	"id" uuid PRIMARY KEY NOT NULL,
	"propietario_id" uuid NOT NULL,
	"publicacion_id" uuid,
	"formacion_id" uuid,
	"experiencia_id" uuid,
	"proyecto_id" uuid,
	"idioma_id" uuid,
	"nombre" varchar(200) NOT NULL,
	"tipo" varchar(30) NOT NULL,
	"tamano" integer NOT NULL,
	"clave" varchar(200) NOT NULL,
	"confirmada_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evidencia_clave_unique" UNIQUE("clave"),
	CONSTRAINT "evidencia_un_registro" CHECK (num_nonnulls("evidencia"."publicacion_id", "evidencia"."formacion_id", "evidencia"."experiencia_id", "evidencia"."proyecto_id", "evidencia"."idioma_id") = 1),
	CONSTRAINT "evidencia_tipo_valido" CHECK ("evidencia"."tipo" in ('application/pdf', 'image/jpeg', 'image/png')),
	CONSTRAINT "evidencia_tamano_valido" CHECK ("evidencia"."tamano" between 1 and 5242880),
	CONSTRAINT "evidencia_nombre_no_vacio" CHECK (btrim("evidencia"."nombre") <> '')
);
--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_publicacion_id_publicacion_id_fk" FOREIGN KEY ("publicacion_id") REFERENCES "public"."publicacion"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_formacion_id_formacion_id_fk" FOREIGN KEY ("formacion_id") REFERENCES "public"."formacion"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_experiencia_id_experiencia_id_fk" FOREIGN KEY ("experiencia_id") REFERENCES "public"."experiencia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_proyecto_id_proyecto_id_fk" FOREIGN KEY ("proyecto_id") REFERENCES "public"."proyecto"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidencia" ADD CONSTRAINT "evidencia_idioma_id_idioma_id_fk" FOREIGN KEY ("idioma_id") REFERENCES "public"."idioma"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "evidencia_propietario_idx" ON "evidencia" USING btree ("propietario_id");