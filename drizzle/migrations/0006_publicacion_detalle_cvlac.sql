ALTER TABLE "publicacion" ADD COLUMN "coautores" varchar(200)[];--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "palabras_clave" varchar(100)[];--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "areas_conocimiento" varchar(200)[];--> statement-breakpoint
ALTER TABLE "publicacion" ADD COLUMN "reconocimientos" varchar(300)[];--> statement-breakpoint
-- Conserva el texto libre anterior como un único coautor, si lo hubiera.
UPDATE "publicacion" SET "coautores" = ARRAY[left("autores", 200)] WHERE "autores" IS NOT NULL AND btrim("autores") <> '';
