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
  const ricarica = pannello.getByText("Ricarica da capo");
  expect(await ricarica.evaluate(el => el.previousElementSibling?.textContent)).toBe("Copia indirizzo");
  expect(await ricarica.evaluate(el => el.clientHeight)).toBeGreaterThanOrEqual(44);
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

for (const modo of ["browser", "standalone", "fullscreen"]) {
  test(`Android in ${modo}`, async ({ page }) => {
    await page.addInitScript(modalita => {
      Object.defineProperty(navigator, "userAgent", { value: "Mozilla Android" });
      const cerca = window.matchMedia.bind(window);
      window.matchMedia = query => cerca(query.includes(`(display-mode: ${modalita})`) ? "all" : query);
    }, modo);
    await page.goto("/?prova");
    await page.getByText("Indirizzo web").tap();
    await expect(page.getByText("Apri nel browser")).toHaveCount(0);
    await expect(page.getByText("Ricarica da capo")).toBeVisible();
    await expect(page.getByText("Per aprirla in Chrome")).toHaveCount(modo === "browser" ? 0 : 1);
  });
}

for (const errore of ["senza rete", "500", "tempo scaduto"]) {
  test(`ricarica con doppio tocco, ${errore}`, async ({ page }) => {
    await page.goto("/?prova");
    await page.getByText("Indirizzo web").tap();
    await page.clock.install();
    const ricarica = page.getByText("Ricarica da capo");
    await ricarica.evaluate((el, erroreSimulato) => {
      document.title = "";
      navigator.serviceWorker.getRegistration = async () => {
        document.title += "registrazione";
        return undefined;
      };
      window.fetch = () => {
        document.title += "rete";
        return new Promise<Response>((resolve, reject) => {
          if (erroreSimulato === "500") setTimeout(() => resolve(new Response(null, { status: 500 })), 1000);
          if (erroreSimulato === "senza rete") setTimeout(() => reject(new Error("rete")), 1000);
        });
      };
      el.dispatchEvent(new Event("click"));
      el.dispatchEvent(new Event("click"));
    }, errore);
    await expect(ricarica).toBeDisabled();
    await expect(page.getByRole("status")).toHaveText("Ricarico...");
    await page.clock.fastForward(8000);
    await expect(ricarica).toBeEnabled();
    await expect(page.getByRole("status")).toHaveText("Serve la rete: non ho toccato niente.");
    await expect(page).toHaveTitle("rete");
    await expect(page).toHaveURL(/\?prova$/);
  });
}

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
