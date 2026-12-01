import { Entity, ObjectIdColumn, Column } from "typeorm";
import { ObjectId } from "mongodb";

// Relación N:M: la playlist guarda los ids de las canciones.
@Entity("playlists")
export class Playlist {
  @ObjectIdColumn() id: ObjectId;
  @Column() nombre: string;
  @Column() songIds: string[];
  @Column() userId: string; // dueño de la playlist
}
