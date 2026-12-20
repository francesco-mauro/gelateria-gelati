// La radice dell'app e la destinazione del tasto di apertura sui diversi dispositivi.
export function indirizzoWeb({ origin, host, protocol }: Pick<Location, "origin" | "host" | "protocol">,
  { userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">) {
  const indirizzo = origin + "/";
  const appleMobile = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);
  const intent = protocol === "https:" && userAgent.includes("Android")
    ? `intent://${host}/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(indirizzo)};end`
    : null;
  return { host, indirizzo, intent, mostraApri: !appleMobile };
}
