import { test, expect } from "@playwright/test";

const API = "http://localhost:3000";

test("flujo principal: login, listar, filtrar, reproducir y agregar a playlist", async ({ page, request }) => {
  // Preparación: usuario nuevo con una playlist propia (creados por API)
  const email = `e2e${Date.now()}@test.com`;
  const reg = await request.post(`${API}/auth/register`, { data: { nombre: "E2E", email, password: "clave123" } });
  const { token } = await reg.json();
  await request.post(`${API}/playlists`, { data: { nombre: "Mi lista E2E" }, headers: { Authorization: `Bearer ${token}` } });

  // 0. Iniciar sesión desde la UI
  await page.goto("/");
  await page.getByTestId("auth-email").fill(email);
  await page.getByTestId("auth-password").fill("clave123");
  await page.getByTestId("auth-submit").click();

  // 1-2. Ver el listado
  await expect(page.getByTestId("song-row").first()).toBeVisible();
  const total = await page.getByTestId("song-row").count();

  // 3. Filtrar por artista
  await page.getByTestId("filter-artist").fill("Luna");
  await expect(page.getByTestId("song-row")).toHaveCount(1);
  expect(total).toBeGreaterThan(1);

  // 4-5. Seleccionar y reproducir (simulado)
  await page.getByTestId("song-play").click();
  await expect(page.getByTestId("player-title")).toHaveText("Sol de verano");
  await expect(page.getByTestId("player-state")).toContainText("Reproduciendo");
  await page.getByTestId("player-toggle").click();
  await expect(page.getByTestId("player-state")).toContainText("En pausa");

  // 6. Agregar a la playlist desde la ventana modal (marcar y guardar)
  await page.getByTestId("add-to-playlist-btn").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("checkbox").first().check();
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();

  // Verificar en la sección de listas de reproducción
  await page.getByRole("button", { name: /^Listas de Reproducción/ }).click();
  await expect(page.getByTestId("playlist-song").first()).toContainText("Sol de verano");
});