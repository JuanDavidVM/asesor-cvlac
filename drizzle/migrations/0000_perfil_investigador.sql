CREATE TABLE "investigador" (
	"id" uuid PRIMARY KEY NOT NULL,
	"titulo_profesional" varchar(200),
	"area_investigacion" varchar(200),
	"institucion" varchar(200),
	"resumen" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "investigador" ADD CONSTRAINT "investigador_id_user_id_fk" FOREIGN KEY ("id") REFERENCES "neon_auth"."user"("id") ON DELETE cascade ON UPDATE no action;