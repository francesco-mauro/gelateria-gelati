import { describe, expect, it } from "vitest";
import { indirizzoWeb } from "../../src/logic/indirizzo";

describe("Indirizzo web", () => {
  const pagina = new URL("https://gelato.example:8443/partita?prova#ordine");

  it("usa solo la radice, anche nel fallback di Chrome su Android", () => {
    expect(indirizzoWeb(pagina, { userAgent: "Mozilla Android 15", maxTouchPoints: 5 })).toEqual({
      host: "gelato.example:8443",
      indirizzo: "https://gelato.example:8443/",
      mostraApri: true,
      intent: "intent://gelato.example:8443/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fgelato.example%3A8443%2F;end",
    });
  });

  it("su Android in sviluppo apre normalmente", () => {
    const locale = new URL("http://localhost:5173/?prova");
    expect(indirizzoWeb(locale, { userAgent: "Android", maxTouchPoints: 5 })).toMatchObject({
      indirizzo: "http://localhost:5173/", intent: null, mostraApri: true,
    });
  });

  it.each([
    ["iPhone", 5, false],
    ["iPad", 5, false],
    ["Macintosh", 2, false],
    ["Macintosh", 1, true],
    ["Windows", 5, true],
  ] as const)("apertura su %s con %i punti di contatto", (userAgent, maxTouchPoints, mostraApri) => {
    expect(indirizzoWeb(pagina, { userAgent, maxTouchPoints })).toMatchObject({ mostraApri, intent: null });
  });
});
