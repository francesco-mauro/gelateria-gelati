import { afterEach, describe, expect, it, vi } from "vitest";
import { indirizzoWeb, ricaricaDaCapo } from "../../src/logic/indirizzo";

describe("Indirizzo web", () => {
  const pagina = new URL("https://gelato.example:8443/partita?prova#ordine");

  it.each([
    ["Android", 5, true, false, true],
    ["Android", 5, false, false, false],
    ["iPhone", 5, true, false, false],
    ["iPad", 5, false, false, false],
    ["Macintosh", 2, true, false, false],
    ["Macintosh", 1, false, true, false],
    ["Windows", 5, true, true, false],
  ] as const)("su %s con %i tocchi, installata %s", (userAgent, maxTouchPoints, installata, mostraApri, mostraNotifica) => {
    expect(indirizzoWeb(pagina, { userAgent, maxTouchPoints }, installata)).toEqual({
      host: pagina.host, indirizzo: "https://gelato.example:8443/", mostraApri, mostraNotifica,
    });
  });
});

describe("Ricarica da capo", () => {
  const radice = "https://gelato.example/";
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([200, 401])("con %i controlla la rete, toglie la registrazione e torna alla radice", async status => {
    const rete = vi.fn<() => Promise<{ status: number }>>(async () => ({ status }));
    const unregister = vi.fn<() => Promise<boolean>>(async () => true);
    const replace = vi.fn<(url: string) => void>();
    const accesso = vi.fn<() => boolean>();
    for (const nome of ["caches", "localStorage", "sessionStorage", "indexedDB"]) {
      vi.stubGlobal(nome, new Proxy({}, { get: accesso, set: accesso }));
    }
    vi.stubGlobal("fetch", rete);
    vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ unregister }) } });
    vi.stubGlobal("location", { replace });
    expect(await ricaricaDaCapo(radice)).toBe(true);
    expect(rete).toHaveBeenCalledWith("/", {
      method: "HEAD", cache: "no-store", credentials: "same-origin", redirect: "error", headers: { Accept: "text/html" },
    });
    expect(rete).toHaveBeenCalledBefore(unregister);
    expect(unregister).toHaveBeenCalledBefore(replace);
    expect(replace).toHaveBeenCalledWith(radice);
    expect(accesso).not.toHaveBeenCalled();
  });

  it("dopo due secondi riparte anche se unregister non finisce", async () => {
    vi.useFakeTimers();
    const replace = vi.fn<(url: string) => void>();
    const unregister = vi.fn<() => Promise<boolean>>(() => new Promise(() => {}));
    vi.stubGlobal("fetch", async () => ({ status: 200 }));
    vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ unregister }) } });
    vi.stubGlobal("location", { replace });
    const esito = ricaricaDaCapo(radice);
    await vi.advanceTimersByTimeAsync(1999);
    expect(replace).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(await esito).toBe(true);
    expect(replace).toHaveBeenCalledWith(radice);
  });
});
