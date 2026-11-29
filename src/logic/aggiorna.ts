// «Cerca aggiornamenti» (scelta di Francesco del 29 novembre 2026, 13:29): il gioco resta salvato sul telefono, quindi
// Laura può tenersi una versione vecchia. Si chiede la pagina alla rete senza copie e si guarda il nome del file del
// gioco (/assets/index-<impronta>.js): se è diverso da quello che sta girando c'è una versione nuova.
export type Esito = "nuova" | "ultima" | "senza-rete";

const SCRIPT = /<script[^>]*\ssrc="([^"]*\/assets\/[^"]+\.js)"/;

export function scriptDellaPagina(html: string): string | undefined {
  return SCRIPT.exec(html)?.[1];
}

export async function cercaAggiornamenti(
  attuale: string | undefined,
  scarica: () => Promise<string>,
  inRete: boolean,
): Promise<Esito> {
  if (!inRete) return "senza-rete";
  let html: string;
  try {
    html = await scarica();
  } catch {
    return "senza-rete";
  }
  const nuovo = scriptDellaPagina(html);
  if (attuale === undefined || nuovo === undefined) return "ultima";
  return nuovo === attuale ? "ultima" : "nuova";
}

// Nel browser: lo script che gira adesso e la pagina presa dalla rete senza copie.
export function cercaNelBrowser(): Promise<Esito> {
  const attuale = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]')?.getAttribute("src") ?? undefined;
  return cercaAggiornamenti(
    attuale,
    async () => {
      const r = await fetch("/", { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      return r.text();
    },
    navigator.onLine,
  );
}
