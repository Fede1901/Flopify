import { Entity, ObjectIdColumn, Column } from "typeorm";
import { ObjectId } from "mongodb";

@Entity("musica")
export class Song {
  @ObjectIdColumn() id: ObjectId;
  @Column() titulo: string;
  @Column() artista: string;
  @Column() genero: string;
  @Column() duracion: number; // segundos
  @Column({ nullable: true }) album?: string;
  @Column({ nullable: true }) anio?: number;
  @Column({ nullable: true }) descripcion?: string;
  @Column({ nullable: true }) audioUrl?: string; // plus: audio real
  @Column({ default: true }) activo: boolean; // baja lógica
}
