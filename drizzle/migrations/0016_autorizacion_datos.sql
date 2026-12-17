CREATE TABLE "autorizacion_datos" (
	"propietario_id" uuid NOT NULL,
	"version" varchar(20) NOT NULL,
	"medio" varchar(20) NOT NULL,
	"aceptada_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "autorizacion_datos_propietario_id_version_pk" PRIMARY KEY("propietario_id","version"),
	CONSTRAINT "autorizacion_datos_medio" CHECK ("autorizacion_datos"."medio" in ('registro', 'pantalla'))
);
--> statement-breakpoint
ALTER TABLE "autorizacion_datos" ADD CONSTRAINT "autorizacion_datos_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;