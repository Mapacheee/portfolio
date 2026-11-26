const languagePage = document.documentElement;
const languageChangeHash = "#language-change";
const fullLanguageMotion = matchMedia("(prefers-reduced-motion: no-preference)");

if (location.hash === languageChangeHash) {
  languagePage.dataset.languageMotion = "entering";
  const cleanUrl = new URL(location.href);
  cleanUrl.hash = "";
  try {
    history.replaceState(history.state, "", cleanUrl);
  } catch {
    // Some local-file previews restrict history updates.
  }
}

function animateLanguageText(element, segmenter, toEnglish, delay) {
  const original = element.firstChild;
  const readable = document.createElement("span");
  readable.className = "language-readable";
  readable.textContent = original.data;

  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");

  const words = original.data.split(/(\s+)/);
  const glyphs = [];
  for (const word of words) {
    if (!word) continue;
    if (/^\s+$/.test(word)) {
      visual.append(word);
      continue;
    }

    const group = document.createElement("span");
    group.className = "language-word";
    for (const { segment } of segmenter.segment(word)) {
      const glyph = document.createElement("span");
      glyph.className = "language-glyph";
      glyph.textContent = segment;
      group.append(glyph);
      glyphs.push(glyph);
    }
    visual.append(group);
  }

  const last = glyphs.length - 1;
  glyphs.forEach((glyph, index) => {
    const position = toEnglish ? index : last - index;
    const stagger = 118 * position / Math.max(last, 1);
    glyph.style.setProperty("--glyph-delay", `${delay + stagger}ms`);
  });

  element.replaceChildren(readable, visual);
  return () => element.replaceChildren(original);
}

function revealLanguage() {
  const restore = [];
  if (fullLanguageMotion.matches && Intl.Segmenter) {
    const lang = languagePage.lang;
    const segmenter = new Intl.Segmenter(lang, { granularity: "grapheme" });
    for (const element of document.querySelectorAll("[data-language-morph]")) {
      if (element.childNodes.length !== 1 || element.firstChild.nodeType !== Node.TEXT_NODE) continue;
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= innerHeight) continue;

      const delay = element.matches(".hero-description") ? 60 : 25;
      restore.push(animateLanguageText(element, segmenter, lang === "en", delay));
    }
  }

  function finish() {
    window.removeEventListener("pagehide", finish);
    for (const restoreText of restore.splice(0)) restoreText();
    if (languagePage.dataset.languageMotion === "entering") {
      delete languagePage.dataset.languageMotion;
    }
  }

  window.addEventListener("pagehide", finish, { once: true });
  setTimeout(finish, 520);
}

document.addEventListener("DOMContentLoaded", () => {
  if (languagePage.dataset.languageMotion === "entering") revealLanguage();

  const toggle = document.querySelector(".language-switch");
  toggle.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    if (languagePage.dataset.languageMotion === "leaving") return;

    const destination = new URL(toggle.href);
    destination.hash = languageChangeHash;
    languagePage.dataset.languageMotion = "leaving";

    const duration = parseFloat(getComputedStyle(languagePage)
      .getPropertyValue("--language-exit-duration")) || 190;

    function reset() {
      clearTimeout(navigate);
      clearTimeout(recover);
      window.removeEventListener("pagehide", reset);
      delete languagePage.dataset.languageMotion;
    }

    const navigate = setTimeout(() => location.assign(destination), duration);
    const recover = setTimeout(reset, 2500);
    window.addEventListener("pagehide", reset, { once: true });
  });
}, { once: true });
