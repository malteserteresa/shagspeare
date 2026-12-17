// Bard's Barbs: front end. No libraries, works fully offline.
const $ = (id) => document.getElementById(id);
const lineEl = $("line"), sourceEl = $("source"), tagEl = $("tag");
const glossEl = $("gloss"), explainBtn = $("explain"), autoread = $("autoread");
const chips = [...document.querySelectorAll(".chip")];

const TAGS = { gentle: "A silly insult", quote: "Real Shakespeare", cheeky: "Cheeky", compliment: "A compliment" };
let current = null;

// ---- settings (remembered on this device if the browser allows it) ----
function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
}
const savedTypes = load("types", null);
if (Array.isArray(savedTypes)) chips.forEach((c) => c.setAttribute("aria-pressed", String(savedTypes.includes(c.dataset.type))));
autoread.checked = load("autoread", true);
autoread.addEventListener("change", () => save("autoread", autoread.checked));

chips.forEach((chip) => chip.addEventListener("click", () => {
  const on = chip.getAttribute("aria-pressed") === "true";
  // keep at least one type switched on
  if (on && chips.filter((c) => c.getAttribute("aria-pressed") === "true").length === 1) return;
  chip.setAttribute("aria-pressed", String(!on));
  save("types", activeTypes());
}));
const activeTypes = () => chips.filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.type);

// ---- speech ----
let voices = [];
const loadVoices = () => { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; };
loadVoices();
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = loadVoices;

function pickVoice(lang) {
  const base = lang.slice(0, 2);
  return voices.find((v) => v.lang === lang && /male|daniel|george|arthur|oliver/i.test(v.name))
      || voices.find((v) => v.lang === lang)
      || voices.find((v) => v.lang.replace("_", "-").startsWith(base));
}

function speak(text, lang = "en-GB") {
  if (!window.speechSynthesis || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.rate = 0.88;   // slow and theatrical
  u.pitch = 0.9;
  speechSynthesis.speak(u);
}

// ---- fetching a new line ----
async function next() {
  const btn = $("go");
  btn.classList.add("pressed");
  setTimeout(() => btn.classList.remove("pressed"), 120);
  try {
    const res = await fetch(`/api/line?types=${activeTypes().join(",")}`);
    if (!res.ok) throw new Error(res.status);
    show(await res.json());
  } catch (err) {
    show({ type: "quote", text: "The server is gone a-wandering. Try again anon.", source: "", meaning: null, de: null, words: null });
  }
}

function show(data) {
  current = data;
  tagEl.textContent = TAGS[data.type] || "\u00a0";
  // keep hyphenated words like "clay-brained" on one line
  lineEl.replaceChildren(...data.text.split(/(\s+)/).map((tok) => {
    if (!tok.includes("-")) return document.createTextNode(tok);
    const s = document.createElement("span"); s.className = "nowrap"; s.textContent = tok; return s;
  }));
  sourceEl.textContent = data.source || "\u00a0";
  for (const el of [tagEl, lineEl, sourceEl]) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh"); }
  glossEl.hidden = true;
  explainBtn.setAttribute("aria-expanded", "false");
  explainBtn.disabled = !(data.meaning || data.words);
  renderGloss(data);
  if (autoread.checked) speak(data.text);
}

function renderGloss(data) {
  glossEl.replaceChildren();
  const h = (tag, text, cls) => { const el = document.createElement(tag); el.textContent = text; if (cls) el.className = cls; return el; };

  if (data.words) {
    glossEl.append(h("h2", "Word by word · Wort für Wort"));
    const dl = document.createElement("dl");
    for (const w of data.words) {
      dl.append(h("dt", w.w));
      const dd = document.createElement("dd");
      dd.append(document.createTextNode(w.en + " · "), h("span", w.de, "de"));
      dl.append(dd);
    }
    glossEl.append(dl);
  }
  if (data.meaning) {
    glossEl.append(h("h2", "What it means"), h("p", data.meaning));
  }
  if (data.de) {
    glossEl.append(h("h2", "Auf Deutsch"), h("p", data.de, "de"));
    const b = h("button", "🔊 Auf Deutsch vorlesen", "tool small");
    b.type = "button";
    b.addEventListener("click", () => speak(data.de, "de-DE"));
    glossEl.append(b);
  }
}

$("go").addEventListener("click", next);
$("speak").addEventListener("click", () => current && speak(current.text));
explainBtn.addEventListener("click", () => {
  glossEl.hidden = !glossEl.hidden;
  explainBtn.setAttribute("aria-expanded", String(!glossEl.hidden));
});

// Space or Enter anywhere = new line (a USB arcade button can send one of these keys).
document.addEventListener("keydown", (e) => {
  if (e.repeat || e.target.closest("button, input")) return;
  if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); next(); }
});
