CREATE TABLE "idioma" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"idioma" varchar(60) NOT NULL,
	"clave" varchar(60) NOT NULL,
	"lectura" varchar(12) NOT NULL,
	"escritura" varchar(12) NOT NULL,
	"habla" varchar(12) NOT NULL,
	"escucha" varchar(12) NOT NULL,
	"reportado_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idioma_no_vacio" CHECK (btrim("idioma"."idioma") <> ''),
	CONSTRAINT "idioma_niveles_validos" CHECK ("idioma"."lectura" in ('deficiente', 'aceptable', 'bueno') and "idioma"."escritura" in ('deficiente', 'aceptable', 'bueno') and "idioma"."habla" in ('deficiente', 'aceptable', 'bueno') and "idioma"."escucha" in ('deficiente', 'aceptable', 'bueno'))
);
--> statement-breakpoint
ALTER TABLE "investigador" ADD COLUMN "aportes" varchar(4000);--> statement-breakpoint
ALTER TABLE "idioma" ADD CONSTRAINT "idioma_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "idioma_propietario_clave_unica" ON "idioma" USING btree ("propietario_id","clave");