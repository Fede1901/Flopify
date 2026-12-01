import { SongService, SongRepo } from "./song.service";
import { Song } from "../../entities/Song";

// DB falsa en memoria: interpreta la query que arma buildSongQuery ($regex + igualdad).
function fakeRepo(data: Partial<Song>[]): SongRepo {
  const matches = (doc: any, q: any) =>
    Object.entries(q).every(([k, v]: [string, any]) =>
      v && v.$regex ? new RegExp(v.$regex, v.$options).test(doc[k]) : doc[k] === v);
  return {
    find: async ({ where }) => data.filter((d) => matches(d, where)) as Song[],
    findOneBy: async () => null,
    save: async (s) => s as Song,
    deleteOne: async () => undefined,
  };
}

const data: Partial<Song>[] = [
  { titulo: "Sol de verano", artista: "Luna García", activo: true },
  { titulo: "Amor eterno", artista: "Carlos Ríos", activo: true },
  { titulo: "Sol de invierno", artista: "Carlos Ríos", activo: true },
  { titulo: "Canción borrada", artista: "Luna García", activo: false },
];
const service = new SongService(fakeRepo(data));

describe("SongService.list - filtros", () => {
  it("filtrar por título devuelve las coincidencias correctas", async () => {
    const r = await service.list({ title: "sol" });
    expect(r.map((s) => s.titulo)).toEqual(["Sol de verano", "Sol de invierno"]);
  });

  it("filtrar por artista no devuelve canciones de otros artistas", async () => {
    const r = await service.list({ artist: "carlos" });
    expect(r).toHaveLength(2);
    expect(r.every((s) => s.artista === "Carlos Ríos")).toBe(true);
  });

  it("no muestra canciones con baja lógica", async () => {
    const r = await service.list({});
    expect(r.find((s) => s.titulo === "Canción borrada")).toBeUndefined();
  });

  it("escapa caracteres especiales de regex", async () => {
    expect(await service.list({ title: ".*" })).toHaveLength(0);
  });

  it("onlyInactive devuelve solo las canciones desactivadas", async () => {
    const r = await service.list({ onlyInactive: true });
    expect(r.map((s) => s.titulo)).toEqual(["Canción borrada"]);
  });
});
