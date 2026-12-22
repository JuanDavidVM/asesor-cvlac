CREATE TABLE "grupo" (
	"clave" varchar(40) PRIMARY KEY NOT NULL,
	"nro" varchar(14) NOT NULL,
	"nombre" varchar(200) NOT NULL,
	"que" varchar(240) NOT NULL,
	"pagina" varchar(500),
	"datos" jsonb NOT NULL,
	"retirado" boolean DEFAULT false NOT NULL,
	"leido_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "grupo_nro_unique" UNIQUE("nro")
);
--> statement-breakpoint
CREATE TABLE "semillero" (
	"clave" varchar(60) PRIMARY KEY NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"facultad" varchar(80) NOT NULL,
	"linea" varchar(240) NOT NULL,
	"grupo" varchar(40),
	"folleto" varchar(500),
	"retirado" boolean DEFAULT false NOT NULL
);
