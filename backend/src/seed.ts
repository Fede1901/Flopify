import { AppDataSource } from "./config/data-source";
import bcrypt from "bcryptjs";
import { Song } from "./entities/Song";
import { Playlist } from "./entities/Playlist";
import { User } from "./entities/User";

const songs = [
  { titulo: "Sol de verano", artista: "Luna García", album: "Calor", anio: 2020, duracion: 210, genero: "Pop", descripcion: "Canción ideal para el verano." },
  { titulo: "Amor eterno", artista: "Carlos Ríos", album: "Romántico", anio: 2019, duracion: 250, genero: "Balada", descripcion: "Una balada que llega al alma." },
  { titulo: "Ritmo salvaje", artista: "DJ Max", album: "Fiesta", anio: 2021, duracion: 180, genero: "Electrónica", descripcion: "Perfecta para bailar toda la noche." },
  { titulo: "Lluvia de estrellas", artista: "Estela Azul", album: "Galaxia", anio: 2018, duracion: 160, genero: "Ambient", descripcion: "Una obra espacial sin comparación." },
  { titulo: "Tiempos modernos", artista: "Retro Beat", album: "Vintage", anio: 2022, duracion: 240, genero: "Synthwave", descripcion: "Sonidos clásicos en tiempos modernos." },
  { titulo: "Fuego y pasión", artista: "Valentina Rey", album: "Latidos", anio: 2023, duracion: 200, genero: "Latino", descripcion: "Romance ardiente y letras profundas." },
];

const users = [
  { nombre: "Administrador", email: "admin@flopify.com", password: "admin123", role: "admin" as const },
  { nombre: "Usuario Demo", email: "demo@flopify.com", password: "demo123", role: "user" as const },
];

AppDataSource.initialize().then(async () => {
  const repo = AppDataSource.getMongoRepository(Song);
  await repo.deleteMany({});
  await AppDataSource.getMongoRepository(Playlist).deleteMany({});
  const userRepo = AppDataSource.getMongoRepository(User);
  await userRepo.deleteMany({});
  for (const u of users) {
    await userRepo.save({ nombre: u.nombre, email: u.email, role: u.role, passwordHash: await bcrypt.hash(u.password, 10) });
  }
  await repo.save(songs.map((s) => ({ ...s, activo: true })) as Song[]);
  console.log(`Seed OK: ${songs.length} canciones`);
  users.forEach((u) => console.log(`  ${u.role}: ${u.email} / ${u.password}`));
  await AppDataSource.destroy();
});
