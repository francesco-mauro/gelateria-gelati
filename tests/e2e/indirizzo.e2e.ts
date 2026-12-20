import { expect, test } from "@playwright/test";

test("dal titolo si copia l'indirizzo senza avviare il gioco", async ({ page }, info) => {
  await page.goto("/?prova#titolo");
  await page.getByRole("button", { name: "Indirizzo web" }).tap();
  const pannello = page.getByRole("dialog");
  const url = new URL(page.url());
  const esito = pannello.getByRole("status");
  await expect(esito).toBeEmpty();
  await expect(esito).toHaveCSS("display", "block");
  await expect(esito).toHaveCSS("margin-top", "0px");
  expect(await esito.evaluate(el => el.previousElementSibling?.textContent))
    .toBe(info.project.name === "iphone" ? "Copia indirizzo" : "Apri nel browser");
  await expect(pannello).toContainText(url.host);
  await expect(pannello.getByText("Apri nel browser")).toHaveCount(info.project.name === "iphone" ? 0 : 1);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (s: string) => { document.title += s; },
    } });
    document.title = "";
  });
  const copia = pannello.getByText("Copia indirizzo");
  await copia.dispatchEvent("pointerup", { button: 0, isPrimary: true });
  await expect(page).toHaveTitle("");
  await copia.tap();
  await expect(page).toHaveTitle(url.origin + "/");
  await expect(pannello.getByRole("status")).toHaveText("Indirizzo copiato");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await pannello.getByText("Copia indirizzo").tap();
  await expect(pannello.getByRole("status")).toContainText("a mano");
  await expect(pannello.locator("p")).toHaveText(url.origin + "/");
  await expect(pannello.locator("p")).toHaveCSS("user-select", "text");
  expect(await pannello.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await pannello.getByText("Chiudi").tap();
  await expect(pannello).toBeHidden();
  expect(await page.evaluate(() => window.giocoProva?.scene.isActive("Titolo"))).toBe(true);
});

test("i comandi isolano gli eventi da Phaser e mantengono la tastiera nativa", async ({ page }) => {
  await page.goto("/?prova");
  const ingresso = page.getByRole("button", { name: "Indirizzo web" });
  const pannello = page.getByRole("dialog");
  for (const elemento of [ingresso, pannello]) {
    const arrivati = await elemento.evaluate(el => {
      const eventi: string[] = [];
      const registra = (e: Event) => eventi.push(e.type);
      for (const tipo of ["touchstart", "touchend", "touchcancel", "mousedown", "mouseup",
        "pointerdown", "pointerup", "keydown", "keyup"]) {
        window.addEventListener(tipo, registra);
        el.dispatchEvent(new Event(tipo, { bubbles: true }));
        window.removeEventListener(tipo, registra);
      }
      return eventi;
    });
    expect(arrivati).toEqual([]);
    if (elemento === ingresso) await ingresso.press("Enter");
  }
  await page.keyboard.press("Escape");
  await expect(pannello).toBeHidden();
  await expect(ingresso).toBeFocused();
  await ingresso.press("Space");
  await pannello.getByText("Chiudi").press("Enter");
  await expect(pannello).toBeHidden();
});
