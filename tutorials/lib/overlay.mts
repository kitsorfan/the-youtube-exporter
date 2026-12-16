/**
 * Everything the film draws over the app: the pointer, the caption, the
 * chapter and DEMO labels, the spotlight and the full-screen title cards.
 *
 * `installOverlay` runs inside the page (it is passed to `addInitScript` as
 * source, so it must stay plain JavaScript: no imports, no types). It lives in
 * a shadow root on its own element at the end of <body>, so the app's styles
 * cannot reach it and React never renders over it. It installs itself again on
 * every full page load; the director keeps the state and hands it back, so a
 * navigation never drops the caption or moves the pointer.
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Card {
  kicker?: string;
  title: string;
  subtitle?: string;
  /** The video's topics, listed down the right of the card. */
  agenda?: string[];
  /**
   * Where the video is in the agenda: the topic at this index is the current one and the ones
   * before it are ticked; -1 is before the first, and the agenda's length is past the last.
   */
  at?: number;
  /** What the narration says over the card; by default its title and subtitle. */
  say?: string;
  /** Small print at the bottom right, such as the music's credit. */
  credit?: string;
  /** Instead of the agenda: columns of ticked items under the title, such as everything a video covered. */
  grid?: { head: string; items: string[] }[];
}

export interface HideRule {
  /** Hide the element whose text starts with this... */
  starts?: string;
  /** ...or ends with this... */
  ends?: string;
  /** ...or rather its nearest ancestor matching this selector. */
  ancestor?: string;
}

export interface OverlayState {
  caption: { text: string; place: "bottom" | "top" } | null;
  chapter: { index: string; title: string } | null;
  card: Card | null;
  spotlight: (Rect & { padding: number }) | null;
  cursor: { x: number; y: number; visible: boolean };
  /** While the film is fast-forwarding (Director.lapse): the pill that says so. */
  lapse?: { text: string } | null;
  badge: string;
  /**
   * The corner the chapter label and the badge sit in: bottom-left by default, bottom-right for a
   * video about something in the app's own bottom-left corner.
   */
  corner?: "left" | "right";
  /** Extra CSS for the app itself, such as hiding a debug label. */
  css: string;
  hide: HideRule[];
}

export function installOverlay() {
  if (window.__tutor) return;

  // The product's brand (record.mts sets it before this runs); neutral ink, paper, coral and blue
  // otherwise. The names below are the roles the default colours play.
  const theme = window.__tutorTheme ?? {};
  const NAVY = theme.dark ?? "#1B1F3B";
  const CREAM = theme.light ?? "#F5F6FA";
  const ORANGE = theme.accent ?? "#E4572E";
  const BLUE = theme.highlight ?? "#2E86DE";
  const FONT = theme.font ?? '"DM Sans", system-ui, sans-serif';
  /** A brand colour at an opacity, for tints. */
  const tint = (color: string, alpha: number) => `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;

  // Types here are fine: Node strips them before the function is turned back into source.
  let state: OverlayState | null = null;
  let root: ShadowRoot | null = null;
  const els: Record<string, HTMLElement> = {};
  let hideQueued = false;

  const STYLE = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .layer { position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
      font-family: ${FONT};
      -webkit-font-smoothing: antialiased; }

    .caption { position: absolute; left: 50%; bottom: 30px; max-width: 840px;
      transform: translate(-50%, 12px); opacity: 0;
      transition: opacity .28s ease, transform .28s ease;
      padding: 14px 26px 15px; border-radius: 16px;
      background: ${tint(NAVY, .94)}; color: ${CREAM};
      box-shadow: 0 10px 30px rgba(10, 15, 30, .28);
      font-size: 24px; line-height: 1.38; font-weight: 500; letter-spacing: .005em;
      text-align: center; text-wrap: balance; }
    .caption.top { bottom: auto; top: 78px; transform: translate(-50%, -12px); }
    .caption.on { opacity: 1; transform: translate(-50%, 0); }

    .corner { position: absolute; left: 18px; bottom: 18px; display: flex;
      flex-direction: column; align-items: flex-start; gap: 8px; }
    .corner.right { left: auto; right: 18px; align-items: flex-end; }
    .chapter { display: flex; align-items: center; gap: 10px; opacity: 0;
      transform: translateX(-8px); transition: opacity .3s ease, transform .3s ease;
      padding: 7px 14px 7px 8px; border-radius: 999px; background: rgba(255,255,255,.96);
      color: ${NAVY}; font-size: 15px; font-weight: 600;
      box-shadow: 0 4px 14px rgba(10, 15, 30, .16); }
    .chapter.on { opacity: 1; transform: none; }
    .chapter b { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
      background: ${BLUE}; color: white; font-size: 13px; font-weight: 700; }
    .badge { padding: 4px 10px; border-radius: 6px; background: ${ORANGE}; color: white;
      font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase;
      box-shadow: 0 3px 10px rgba(10, 15, 30, .18); }

    .spot { position: absolute; border-radius: 14px; opacity: 0;
      box-shadow: 0 0 0 3px ${ORANGE}, 0 0 0 200vmax rgba(15, 23, 42, .42);
      transition: opacity .35s ease, left .45s cubic-bezier(.5,0,.2,1), top .45s cubic-bezier(.5,0,.2,1),
        width .45s cubic-bezier(.5,0,.2,1), height .45s cubic-bezier(.5,0,.2,1); }
    .spot.on { opacity: 1; }

    .card { position: absolute; inset: 0; display: flex; flex-direction: column;
      justify-content: center; padding: 0 120px; background: ${NAVY}; color: ${CREAM};
      opacity: 0; transition: opacity .45s ease; }
    .card.on { opacity: 1; }
    .card .body { display: flex; align-items: center; gap: 84px; }
    .card .text { flex: 1; min-width: 0; }
    .card .text.rise { animation: rise .55s cubic-bezier(.2,.7,.3,1) both; }
    @keyframes rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
    .card .kicker { color: ${ORANGE}; font-size: 18px; font-weight: 700; letter-spacing: .18em;
      text-transform: uppercase; margin-bottom: 22px; }
    .card .title { font-size: 66px; line-height: 1.06; font-weight: 700; letter-spacing: -.02em;
      max-width: 1000px; text-wrap: balance; }
    .card .subtitle { margin-top: 24px; font-size: 26px; line-height: 1.4; color: ${tint(CREAM, .74)};
      max-width: 900px; text-wrap: balance; }

    .agenda { flex: none; width: 430px; padding: 4px 0 4px 26px;
      border-left: 2px solid ${tint(CREAM, .14)}; }
    .agenda .head { margin: 0 0 12px 14px; font-size: 14px; font-weight: 700; letter-spacing: .16em;
      text-transform: uppercase; color: ${tint(CREAM, .5)}; }
    .agenda ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
    .agenda li { display: flex; align-items: center; gap: 14px; padding: 9px 14px; border-radius: 12px;
      font-size: 19px; line-height: 1.25; font-weight: 500; color: ${tint(CREAM, .42)};
      transition: background .45s ease, color .45s ease; }
    .agenda li i { flex: none; display: grid; place-items: center; width: 30px; height: 30px;
      border-radius: 50%; border: 2px solid ${tint(CREAM, .26)}; font-style: normal;
      font-size: 14px; font-weight: 700; transition: background .45s ease, border-color .45s ease; }
    .agenda.ahead li { color: ${tint(CREAM, .8)}; }
    .agenda li.done { color: ${tint(CREAM, .6)}; }
    .agenda li.done i { background: ${tint(CREAM, .16)}; border-color: transparent; }
    .agenda li.now { background: ${tint(ORANGE, .17)}; color: ${CREAM}; font-weight: 700; }
    .agenda li.now i { background: ${ORANGE}; border-color: ${ORANGE}; color: white; }
    .card .foot { position: absolute; left: 120px; right: 120px; bottom: 56px; display: flex;
      align-items: center; gap: 14px; color: ${tint(CREAM, .6)}; font-size: 16px; }
    .card .foot .credit { margin-left: auto; font-size: 14px; color: ${tint(CREAM, .5)}; }
    .card .rule { position: absolute; left: 120px; top: 96px; width: 64px; height: 5px;
      border-radius: 3px; background: ${ORANGE}; }

    .lapse { position: absolute; left: 50%; top: 74px; display: flex; align-items: center; gap: 10px;
      transform: translate(-50%, -8px); opacity: 0; transition: opacity .2s ease, transform .2s ease;
      padding: 8px 18px 8px 12px; border-radius: 999px; background: ${BLUE}; color: white;
      font-size: 17px; font-weight: 600; box-shadow: 0 8px 24px rgba(10, 15, 30, .28); }
    .lapse.on { opacity: 1; transform: translate(-50%, 0); }
    .lapse .ff { display: flex; gap: 1px; }
    .lapse .ff i { width: 0; height: 0; border-top: 8px solid transparent; border-bottom: 8px solid transparent;
      border-left: 11px solid white; animation: ff 0.6s linear infinite; }
    .lapse .ff i + i { animation-delay: .3s; }
    @keyframes ff { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }

    .card .grid { display: none; margin-top: 34px; gap: 26px; grid-template-columns: repeat(4, 1fr); }
    .card.gridded .grid { display: grid; }
    .card.gridded .agenda { display: none !important; }
    .card.gridded .title { font-size: 46px; }
    .card.gridded .subtitle { margin-top: 12px; font-size: 21px; }
    .card.gridded .kicker { margin-bottom: 14px; }
    .card .grid .col h4 { margin: 0 0 10px; font-size: 14px; font-weight: 700; letter-spacing: .14em;
      text-transform: uppercase; color: ${ORANGE}; }
    .card .grid ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
    .card .grid li { display: flex; gap: 9px; align-items: baseline; font-size: 16.5px; line-height: 1.3;
      color: ${tint(CREAM, .88)}; }
    .card .grid li::before { content: "✓"; flex: none; color: ${ORANGE}; font-weight: 700; }
    .card .grid .col { opacity: 0; }
    .card.gridded.on .grid .col { animation: rise .55s cubic-bezier(.2,.7,.3,1) both; }
    .card.gridded.on .grid .col:nth-child(2) { animation-delay: .12s; }
    .card.gridded.on .grid .col:nth-child(3) { animation-delay: .24s; }
    .card.gridded.on .grid .col:nth-child(4) { animation-delay: .36s; }

    .cursor { position: absolute; left: 0; top: 0; width: 30px; height: 30px; opacity: 0;
      transition: opacity .2s ease; will-change: transform; }
    .cursor.on { opacity: 1; }
    .cursor svg { width: 30px; height: 30px; transform-origin: 3px 2px; transition: transform .12s ease;
      filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
    .cursor.down svg { transform: scale(.86); }
    .ripple { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%;
      border: 3px solid ${ORANGE}; opacity: .9; animation: ripple .55s ease-out forwards; }
    @keyframes ripple { from { transform: scale(.2); opacity: .95; } to { transform: scale(1.35); opacity: 0; } }
  `;

  const CURSOR_SVG =
    '<svg viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M4 2.5 L4 24 L9.6 18.9 L13.4 27.2 L17.3 25.4 L13.6 17.3 L21 17.1 Z" ' +
    `fill="#fff" stroke="${NAVY}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

  function el(tag: string, cls: string, parent?: Node): HTMLElement {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  }

  function build() {
    if (!document.body || !document.head) return false;
    if (!els.pageCss || !document.head.contains(els.pageCss)) {
      const fonts = document.createElement("link");
      fonts.rel = "stylesheet";
      fonts.href =
        "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..700&display=swap";
      document.head.appendChild(fonts);
      els.pageCss = document.createElement("style");
      els.pageCss.id = "tutor-page-css";
      document.head.appendChild(els.pageCss);
    }
    if (root && document.body.contains(root.host)) return true;

    const host = document.createElement("div");
    host.id = "tutor-overlay";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);
    root = host.attachShadow({ mode: "closed" });
    el("style", "", root).textContent = STYLE;
    const layer = el("div", "layer", root);

    els.spot = el("div", "spot", layer);
    els.caption = el("div", "caption", layer);
    const corner = el("div", "corner", layer);
    els.corner = corner;
    els.chapter = el("div", "chapter", corner);
    els.badge = el("div", "badge", corner);

    els.card = el("div", "card", layer);
    els.card.innerHTML =
      '<div class="rule"></div><div class="body"><div class="text"><div class="kicker"></div>' +
      '<div class="title"></div><div class="subtitle"></div><div class="grid"></div></div>' +
      '<div class="agenda"><div class="head">In this video</div><ol></ol></div></div>' +
      '<div class="foot"><span class="badge"></span><span class="app"></span>' +
      '<span class="credit"></span></div>';
    // The app's name, as users know it (the product's appName): text, never markup.
    els.card.querySelector<HTMLElement>(".foot .app")!.textContent = theme.app ?? "";

    els.lapse = el("div", "lapse", layer);
    els.lapse.innerHTML = '<span class="ff"><i></i><i></i></span><span class="text"></span>';

    els.ripples = el("div", "", layer);
    els.cursor = el("div", "cursor", layer);
    els.cursor.innerHTML = CURSOR_SVG;
    return true;
  }

  function moveCursor(x: number, y: number) {
    if (!els.cursor) return;
    els.cursor.style.transform = `translate(${x - 3}px, ${y - 2}px)`;
    if (state) {
      state.cursor.x = x;
      state.cursor.y = y;
    }
  }

  function applyHide() {
    hideQueued = false;
    if (!state || !document.body) return;
    for (const rule of state.hide) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const text = (node.textContent || "").trim();
        if (!text) continue;
        if (rule.starts && !text.startsWith(rule.starts)) continue;
        if (rule.ends && !text.endsWith(rule.ends)) continue;
        const start = node.parentElement;
        const target = (
          rule.ancestor && start ? start.closest(rule.ancestor) : start
        ) as HTMLElement | null;
        if (target && target.style.display !== "none")
          target.style.setProperty("display", "none", "important");
      }
    }
  }

  function render(instant: boolean) {
    if (!state || !build()) return;
    const layer = root!.querySelector<HTMLElement>(".layer")!;
    if (instant)
      layer.querySelectorAll<HTMLElement>("*").forEach((n) => (n.style.transition = "none"));

    els.pageCss.textContent = state.css;

    const cap = state.caption;
    if (cap && els.caption.dataset.text !== cap.text) {
      els.caption.dataset.text = cap.text;
      // A word with a hyphen in it ("sign-on", "time-off") stays whole when the caption wraps.
      els.caption.replaceChildren(
        ...cap.text.split(/(\S*\w-\w\S*)/).map((part, i) => {
          if (i % 2 === 0) return document.createTextNode(part);
          const word = document.createElement("span");
          word.style.whiteSpace = "nowrap";
          word.textContent = part;
          return word;
        })
      );
    }
    els.caption.classList.toggle("top", !!cap && cap.place === "top");
    els.caption.classList.toggle("on", !!cap && !state.card);

    const ch = state.chapter;
    if (ch) els.chapter.innerHTML = `<b>${ch.index}</b><span></span>`;
    if (ch) els.chapter.querySelector("span")!.textContent = ch.title;
    els.chapter.classList.toggle("on", !!ch && !state.card);
    els.corner.classList.toggle("right", state.corner === "right");
    els.badge.textContent = state.badge;
    els.badge.style.display = state.badge ? "" : "none";

    const lapse = state.lapse;
    if (lapse) els.lapse.querySelector(".text")!.textContent = lapse.text;
    els.lapse.classList.toggle("on", !!lapse && !state.card);

    const sp = state.spotlight;
    const spotWasOn = els.spot.classList.contains("on");
    if (sp) {
      // Coming on, it appears where it belongs; only a spotlight already on glides to its next place.
      if (!spotWasOn) els.spot.style.transition = "opacity .35s ease";
      Object.assign(els.spot.style, {
        left: `${sp.x - sp.padding}px`,
        top: `${sp.y - sp.padding}px`,
        width: `${sp.width + sp.padding * 2}px`,
        height: `${sp.height + sp.padding * 2}px`,
      });
    }
    els.spot.classList.toggle("on", !!sp && !state.card);
    if (sp && !spotWasOn) {
      void els.spot.offsetWidth;
      requestAnimationFrame(() => (els.spot.style.transition = ""));
    }

    const card = state.card;
    if (card) {
      const text = els.card.querySelector<HTMLElement>(".text")!;
      const key = [card.kicker, card.title, card.subtitle].join("\u0000");
      // New words rise into place, also when one card turns into the next without fading out.
      if (text.dataset.key !== key) {
        text.dataset.key = key;
        text.classList.remove("rise");
        void text.offsetWidth;
        if (!instant) text.classList.add("rise");
      }
      els.card.querySelector(".kicker")!.textContent = card.kicker || "";
      els.card.querySelector(".title")!.textContent = card.title;
      els.card.querySelector(".subtitle")!.textContent = card.subtitle || "";
      els.card.querySelector(".foot .badge")!.textContent = state.badge;
      els.card.querySelector(".foot .credit")!.textContent = card.credit || "";

      const grid = els.card.querySelector<HTMLElement>(".grid")!;
      const columns = card.grid || [];
      els.card.classList.toggle("gridded", columns.length > 0);
      const gridKey = JSON.stringify(columns);
      if (grid.dataset.key !== gridKey) {
        grid.dataset.key = gridKey;
        grid.replaceChildren(
          ...columns.map((column) => {
            const col = document.createElement("div");
            col.className = "col";
            const head = document.createElement("h4");
            head.textContent = column.head;
            const list = document.createElement("ul");
            column.items.forEach((item) => {
              const li = document.createElement("li");
              li.textContent = item;
              list.appendChild(li);
            });
            col.append(head, list);
            return col;
          })
        );
      }

      const agenda = els.card.querySelector<HTMLElement>(".agenda")!;
      const topics = card.agenda || [];
      const at = card.at ?? -1;
      agenda.style.display = topics.length ? "" : "none";
      agenda.classList.toggle("ahead", at < 0);
      const list = agenda.querySelector("ol")!;
      if (list.children.length !== topics.length) {
        list.innerHTML = topics.map(() => "<li><i></i><span></span></li>").join("");
      }
      topics.forEach((topic, i) => {
        const item = list.children[i] as HTMLElement;
        item.className = i < at ? "done" : i === at ? "now" : "";
        item.querySelector("i")!.textContent = i < at ? "✓" : String(i + 1);
        item.querySelector("span")!.textContent = topic;
      });
    }
    els.card.classList.toggle("on", !!card);

    els.cursor.classList.toggle("on", state.cursor.visible && !card);
    moveCursor(state.cursor.x, state.cursor.y);

    if (instant) {
      void layer.offsetHeight;
      layer.querySelectorAll<HTMLElement>("*").forEach((n) => (n.style.transition = ""));
    }
    applyHide();
  }

  window.addEventListener("mousemove", (e) => moveCursor(e.clientX, e.clientY), {
    capture: true,
    passive: true,
  });
  window.addEventListener(
    "mousedown",
    (e) => {
      if (!els.cursor) return;
      els.cursor.classList.add("down");
      const ring = el("div", "ripple", els.ripples);
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      setTimeout(() => ring.remove(), 700);
    },
    { capture: true, passive: true }
  );
  window.addEventListener("mouseup", () => els.cursor && els.cursor.classList.remove("down"), {
    capture: true,
    passive: true,
  });

  new MutationObserver(() => {
    const lost =
      (root && !document.documentElement.contains(root.host)) ||
      (els.pageCss && !document.documentElement.contains(els.pageCss));
    if (lost) {
      if (root && !document.documentElement.contains(root.host)) root = null;
      render(true);
    }
    if (!hideQueued) {
      hideQueued = true;
      requestAnimationFrame(applyHide);
    }
    // The document itself: init scripts run before <html> exists.
  }).observe(document, { childList: true, subtree: true });

  window.__tutor = {
    set(next, instant) {
      state = next;
      if (document.body) render(!!instant);
      else document.addEventListener("DOMContentLoaded", () => render(true), { once: true });
    },
  };
}

declare global {
  interface Window {
    __tutor?: { set(state: OverlayState, instant?: boolean): void };
    /** The product's brand colours and font (see Brand in product.mts). */
    __tutorTheme?: Partial<{ dark: string; light: string; accent: string; highlight: string; font: string; app: string }>;
  }
}
