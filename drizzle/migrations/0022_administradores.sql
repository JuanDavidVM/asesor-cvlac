CREATE TABLE "administrador" (
	"usuario_id" uuid PRIMARY KEY NOT NULL,
	"nombrado_por" uuid,
	"fijo" boolean DEFAULT true NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "administrador" ADD CONSTRAINT "administrador_usuario_id_investigador_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "administrador" ADD CONSTRAINT "administrador_nombrado_por_investigador_id_fk" FOREIGN KEY ("nombrado_por") REFERENCES "public"."investigador"("id") ON DELETE set null ON UPDATE no action;