ALTER TABLE "publicacion" DROP CONSTRAINT "publicacion_requeridos_por_tipo";--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "tipo_articulo" varchar(20);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "fasciculo" varchar(50);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "serie" varchar(50);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "pagina_inicial" varchar(20);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "pagina_final" varchar(20);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "idioma" varchar(60);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "numero_paginas" smallint;--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "edicion" varchar(50);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "medio_publicacion" varchar(30);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "disciplinas" varchar(200)[];--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "medio_divulgacion" varchar(60);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "modalidad" varchar(20);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "tipo_evento" varchar(100);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "ambito" varchar(20);--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "fecha_inicio" date;--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "fecha_fin" date;--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "roles" varchar(30)[];--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "proyecto" varchar(300);--> statement-breakpoint
ALTER TABLE "publicacion" ADD CONSTRAINT "publicacion_paginas_validas" CHECK ("publicacion"."numero_paginas" > 0);--> statement-breakpoint
ALTER TABLE "publicacion" ADD CONSTRAINT "publicacion_fechas_validas" CHECK ("publicacion"."fecha_fin" >= "publicacion"."fecha_inicio");--> statement-breakpoint
ALTER TABLE "publicacion" ADD CONSTRAINT "publicacion_requeridos_por_tipo" CHECK (case "publicacion"."tipo"
        when 'articulo' then "publicacion"."revista" is not null
        when 'libro' then "publicacion"."editorial" is not null
        when 'capitulo_libro' then "publicacion"."libro" is not null
        when 'ponencia' then "publicacion"."evento" is not null
        when 'investigacion' then true
        else false
      end);