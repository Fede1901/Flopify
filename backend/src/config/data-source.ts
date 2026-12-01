import "reflect-metadata";
import "dotenv/config";
import { DataSource } from "typeorm";
import { Song } from "../entities/Song";
import { Playlist } from "../entities/Playlist";
import { User } from "../entities/User";

export const AppDataSource = new DataSource({
  type: "mongodb",
  url: process.env.MONGO_URL || "mongodb://localhost:27017/spotify",
  entities: [Song, Playlist, User],
  synchronize: true,
});
