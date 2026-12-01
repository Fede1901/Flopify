import { Entity, ObjectIdColumn, Column, Index } from "typeorm";
import { ObjectId } from "mongodb";

@Entity("usuarios")
export class User {
  @ObjectIdColumn() id: ObjectId;
  @Index({ unique: true }) @Column() email: string;
  @Column() nombre: string;
  @Column() passwordHash: string;
  @Column() role: "admin" | "user";
}
