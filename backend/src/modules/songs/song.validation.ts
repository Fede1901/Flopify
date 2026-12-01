import { z } from "zod";

export const songSchema = z.object({
  titulo: z.string().trim().min(1, "El título es obligatorio").max(100),
  artista: z.string().trim().min(1, "El artista es obligatorio").max(100),
  genero: z.string().trim().min(1, "El género es obligatorio").max(50),
  duracion: z.coerce.number().int().positive("La duración debe ser mayor a 0"),
  album: z.string().trim().max(100).optional(),
  anio: z.coerce.number().int().min(1900).max(2100).optional(),
  descripcion: z.string().trim().max(500).optional(),
});

export const songUpdateSchema = songSchema.partial();
