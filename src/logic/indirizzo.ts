// La radice dell'app e la destinazione del tasto di apertura sui diversi dispositivi.
export function indirizzoWeb({ origin, host }: Pick<Location, "origin" | "host">,
  { userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">, installata: boolean) {
  const indirizzo = origin + "/";
  const appleMobile = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  const android = userAgent.includes("Android");
  return { host, indirizzo, mostraApri: !appleMobile && !android, mostraNotifica: android && installata };
}

export async function ricaricaDaCapo(indirizzo: string): Promise<boolean> {
  const attesa = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
  try {
    const risposta = await Promise.race([
      fetch("/", {
        method: "HEAD", cache: "no-store", credentials: "same-origin", redirect: "error",
        headers: { Accept: "text/html" },
      }),
      attesa(8000),
    ]);
    if (!risposta || risposta.status >= 500) return false;
  } catch {
    return false;
  }
  try {
    await Promise.race([
      navigator.serviceWorker?.getRegistration().then(r => r?.unregister()),
      attesa(2000),
    ]);
  } catch {
    // Anche senza poter togliere la registrazione si torna alla radice.
  }
  location.replace(indirizzo);
  return true;
}
