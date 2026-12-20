// Controlli HTML sopra il canvas del titolo, per poter selezionare l'indirizzo anche senza appunti.
import type Phaser from "phaser";
import { TESTI } from "../data/testi";
import { COLORI, esa, FONT, LARGO } from "../disegno/stile";
import { indirizzoWeb, ricaricaDaCapo } from "../logic/indirizzo";
import stile from "./indirizzo.module.css";

export function aggiungiIndirizzo(scena: Phaser.Scene): HTMLDialogElement {
  const ascoltatori = new AbortController();
  const { signal } = ascoltatori;
  function tasto(testo: string, azione: () => void): HTMLButtonElement {
    const b = document.createElement("button");
    b.textContent = testo;
    b.addEventListener("click", azione, { signal });
    return b;
  }

  const testi = TESTI.web;
  const web = indirizzoWeb(location, navigator, matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches);
  const pannello = document.createElement("dialog");
  pannello.className = stile.indirizzo;
  pannello.setAttribute("aria-label", testi.titolo);
  pannello.style.background = esa(COLORI.muro);
  pannello.style.setProperty("--banco", esa(COLORI.banco));
  const titolo = document.createElement("strong");
  titolo.textContent = testi.titolo;
  const sito = document.createElement("p");
  sito.textContent = web.host;
  const esito = document.createElement("div");
  esito.setAttribute("role", "status");
  const copia = tasto(testi.copia, async () => {
    try {
      await navigator.clipboard.writeText(web.indirizzo);
      esito.textContent = testi.copiato;
    } catch {
      sito.textContent = web.indirizzo;
      esito.textContent = testi.manuale;
    }
  });
  const ricarica = tasto(testi.ricarica, async () => {
    if (ricarica.disabled) return;
    ricarica.disabled = true;
    esito.textContent = testi.ricarico;
    const partita = await ricaricaDaCapo(web.indirizzo);
    if (partita) await new Promise(resolve => setTimeout(resolve, 10000));
    ricarica.disabled = false;
    esito.textContent = partita ? "" : testi.senzaRete;
  });
  pannello.append(titolo, sito, copia, ricarica);
  if (web.mostraApri) {
    pannello.append(tasto(testi.apri, () => window.open(web.indirizzo, "_blank", "noopener")));
  }
  if (web.mostraNotifica) {
    const nota = document.createElement("small");
    nota.textContent = testi.chrome;
    pannello.append(nota);
  }
  pannello.append(esito, tasto(testi.chiudi, () => pannello.close()));

  const ingresso = tasto(testi.titolo, () => {
    sito.textContent = web.host;
    if (!ricarica.disabled) esito.textContent = "";
    pannello.showModal();
  });
  ingresso.className = stile.indirizzo;
  ingresso.setAttribute("aria-haspopup", "dialog");
  for (const elemento of [ingresso, pannello]) {
    // Phaser ascolta anche gli eventi fuori dal canvas su window.
    for (const evento of [
      "touchstart", "touchend", "touchcancel", "mousedown", "mouseup",
      "pointerdown", "pointerup", "keydown", "keyup",
    ]) {
      elemento.addEventListener(evento, (e) => e.stopPropagation(), { signal });
    }
    elemento.style.fontFamily = FONT;
    elemento.style.color = esa(COLORI.scuro);
  }
  document.body.append(ingresso, pannello);
  const posiziona = (): void => {
    const { left, bottom, width } = scena.game.canvas.getBoundingClientRect();
    ingresso.style.left = `${left + width / 2}px`;
    ingresso.style.top = `${bottom}px`;
    ingresso.style.width = `${width / 2}px`;
    ingresso.style.fontSize = `${12 * width / LARGO}px`;
    ingresso.style.height = `${44 * width / LARGO}px`;
  };
  posiziona();
  scena.scale.on("resize", posiziona);
  const pulisci = (): void => {
    if (signal.aborted) return;
    ascoltatori.abort();
    scena.events.off("shutdown", pulisci);
    scena.events.off("destroy", pulisci);
    scena.scale.off("resize", posiziona);
    ingresso.remove();
    pannello.remove();
  };
  scena.events.once("shutdown", pulisci);
  scena.events.once("destroy", pulisci);
  return pannello;
}
