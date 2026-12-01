import { ObjectId } from "mongodb";
// Convierte un string en ObjectId o lanza un error 400 si no tiene el formato correcto.
export function toObjectId(id: string): ObjectId {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    const err: any = new Error("Id inválido");
    err.status = 400;          // el manejador de errores de app.ts lo convierte en 400
    throw err;
  }
  return new ObjectId(id);
}