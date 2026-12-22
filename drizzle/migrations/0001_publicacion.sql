CREATE TABLE "publicacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"propietario_id" uuid NOT NULL,
	"tipo" varchar(20) NOT NULL,
	"titulo" varchar(500) NOT NULL,
	"anio" smallint NOT NULL,
	"mes" smallint,
	"autores" varchar(1000),
	"doi" varchar(255),
	"url" varchar(2048),
	"descripcion" varchar(4000),
	"revista" varchar(300),
	"issn" varchar(9),
	"volumen" varchar(50),
	"numero" varchar(50),
	"paginas" varchar(50),
	"editorial" varchar(300),
	"isbn" varchar(17),
	"libro" varchar(500),
	"evento" varchar(300),
	"institucion" varchar(300),
	"ciudad" varchar(120),
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "publicacion_titulo_no_vacio" CHECK (btrim("publicacion"."titulo") <> ''),
	CONSTRAINT "publicacion_anio_valido" CHECK ("publicacion"."anio" between 1900 and 2100),
	CONSTRAINT "publicacion_mes_valido" CHECK ("publicacion"."mes" between 1 and 12),
	CONSTRAINT "publicacion_requeridos_por_tipo" CHECK (case "publicacion"."tipo"
        when 'articulo' then "publicacion"."revista" is not null
        when 'libro' then "publicacion"."editorial" is not null
        when 'capitulo_libro' then "publicacion"."libro" is not null
        when 'ponencia' then "publicacion"."evento" is not null
        when 'investigacion' then "publicacion"."institucion" is not null
        else false
      end)
);
--> statement-breakpoint
ALTER TABLE "publicacion" ADD CONSTRAINT "publicacion_propietario_id_investigador_id_fk" FOREIGN KEY ("propietario_id") REFERENCES "public"."investigador"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "publicacion_propietario_idx" ON "publicacion" USING btree ("propietario_id");