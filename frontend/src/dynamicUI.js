/* GrosGo "dynamic" layer (v6)
   - cards / sections rise in ONLY when you scroll to them (phones AND desktop)
   - sets --sp (0 → 1 as you scroll) and data-mood (morning / day / evening) for theme.css
   - phones only: header hides while scrolling down, tap ripple, tiny haptic tick */

const REVEAL = [
  ".home-product-section", ".gg-collections", ".home-highlights", ".product-page-related",
  ".compact-product-grid > *",
  ".section-title", ".product-card", ".category-card", ".trust-card", ".quick-card",
  ".stat", ".editorial-banner", ".ab-value", ".ab-step", ".ab-faq-item",
  ".ct", ".deal-card", ".combo-card", ".co-card", ".summary-card", ".marquee-wrap",
  ".footer-grid > div", ".collection-products-head",
  ".ftd-steps", ".why-intro", ".why-row", ".stay"
].join(",");

export function initDynamicUI() {
  if (typeof window === "undefined") return;
  const phone = window.matchMedia("(max-width: 760px)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* ---------- 1) time-of-day mood (used by theme.css) ---------- */
  const hour = new Date().getHours();
  root.dataset.mood = hour < 11 ? "morning" : hour < 17 ? "day" : "evening";

  /* ---------- 2) scroll reveal (all screen sizes) ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const finish = (el) => {
      el.classList.remove("rv", "in");
      el.style.removeProperty("--rv-d");
    };
    const show = (el) => {
      io.unobserve(el);
      el.classList.add("in");
      el.addEventListener("animationend", function done(ev) {
        if (ev.target !== el || ev.animationName !== "rvIn") return;
        el.removeEventListener("animationend", done);
        finish(el);
      });
      setTimeout(() => finish(el), 2500);          // cleanup only, after the animation has played
    };

    const io = new IntersectionObserver((entries) => {
      const entering = [];
      entries.forEach((e) => {
        if (e.isIntersecting) entering.push(e);
        else if (e.boundingClientRect.top < 0) { io.unobserve(e.target); finish(e.target); }   // already scrolled past: no animation
      });
      // elements that arrive together are staggered: top-to-bottom, left-to-right
      entering
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e, k) => {
          e.target.style.setProperty("--rv-d", Math.min(k, 3) * 30 + "ms");
          show(e.target);
        });
    }, { threshold: 0, rootMargin: phone ? "0px 0px -64px 0px" : "0px" });

    const observe = (el) => {
      if (el.dataset.rv) return;
      el.dataset.rv = "1";
      // Motion components manage their own entrance.
      if (el.style.opacity || el.parentElement?.style.opacity) return;
      el.classList.add("rv");
      io.observe(el);
    };
    const tag = (node) => {
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches(REVEAL)) observe(node);
      node.querySelectorAll(REVEAL).forEach(observe);
    };
    const app = document.getElementById("root") || document.body;
    new MutationObserver(records => {
      for (const record of records) record.addedNodes.forEach(tag);
    }).observe(app, { childList: true, subtree: true });
    tag(app);
  }

  if (!phone) return;     // everything below is phone-only

  /* ---------- 3) header hides on scroll down ---------- */
  let last = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = window.scrollY, d = y - last;
    if (Math.abs(d) < 8) return;
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest(".site-header");
    document.body.classList.toggle("hdr-hide", d > 0 && y > 140 && !typing);
    last = y;
  }, { passive: true });

  /* ---------- 4) tap ripple ---------- */
  if (!reduce) {
    document.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest && e.target.closest(".button, .add-button");
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "ripple";
      s.style.left = e.clientX - r.left + "px";
      s.style.top = e.clientY - r.top + "px";
      btn.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
      setTimeout(() => s.remove(), 900);
    }, { passive: true });
  }

  /* ---------- 5) tiny haptic tick on key taps (Android) ---------- */
  if (navigator.vibrate) {
    document.addEventListener("click", (e) => {
      const hit = e.target.closest && e.target.closest(".add-button, .stepper button, .heart-button, .bn-item, .ag-chip, .cat-chip");
      if (hit) navigator.vibrate(10);
    }, { passive: true });
  }
}
