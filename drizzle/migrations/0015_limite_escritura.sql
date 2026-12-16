CREATE TABLE "limite_escritura" (
	"propietario_id" uuid NOT NULL,
	"ventana" timestamp with time zone NOT NULL,
	"cuenta" integer NOT NULL,
	CONSTRAINT "limite_escritura_propietario_id_ventana_pk" PRIMARY KEY("propietario_id","ventana"),
	CONSTRAINT "limite_escritura_cuenta_positiva" CHECK ("limite_escritura"."cuenta" > 0)
);
--> statement-breakpoint
ALTER TABLE "limite_escritura" ADD CONSTRAINT "limite_escritura_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;