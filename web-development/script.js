const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

/* ===== dark / light mode ===== */
const themeBtn = $("#themeBtn");
const setTheme = t => { root.dataset.theme = t; save("theme", t); };
themeBtn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    document.startViewTransition ? document.startViewTransition(() => setTheme(next)) : setTheme(next);
});

/* ===== scroll reveal + counters ===== */
const countUp = el => {
    const end = +el.dataset.count, suffix = el.dataset.suffix || "";
    let n = 0;
    const step = () => {
        n += Math.max(1, end / 50);
        if (n >= end) { el.textContent = end + suffix; return; }
        el.textContent = Math.floor(n) + suffix;
        requestAnimationFrame(step);
    };
    step();
};
const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("show");
    $$("[data-count]", e.target).forEach(countUp);
    io.unobserve(e.target);
}), { threshold: 0.12 });
$$(".reveal").forEach((el, i) => {
    if (!el.classList.contains("project-card")) el.style.setProperty("--d", (i % 4) * 0.1 + "s");
    io.observe(el);
});

/* ===== scroll progress + orb parallax ===== */
const bar = $(".progress"), orbs = $$(".orb");
addEventListener("scroll", () => {
    bar.style.width = (root.scrollTop / (root.scrollHeight - root.clientHeight)) * 100 + "%";
    orbs.forEach((o, i) => o.style.translate = `0 ${scrollY * (0.08 + i * 0.05)}px`);
}, { passive: true });

/* ===== 3D particle field (follows mouse, turns with scroll, takes the accent colour) ===== */
if (!reduce) {
    const cv = document.createElement("canvas");
    cv.id = "fx";
    document.body.prepend(cv);
    const g = cv.getContext("2d");
    let W, H, P = [], mx = 0, tx = 0, col = "#6fc7ff", fr = 0;
    const size = () => {
        W = cv.width = innerWidth; H = cv.height = innerHeight;
        P = Array.from({ length: innerWidth < 700 ? 34 : 70 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * 2 - 1, v: (Math.random() - .5) * .0007 }));
    };
    size();
    addEventListener("resize", size);
    addEventListener("mousemove", e => tx = e.clientX / innerWidth - .5);
    const draw = () => {
        if (fr++ % 30 === 0) col = getComputedStyle(root).getPropertyValue("--cyan").trim() || col;
        mx += (tx - mx) * .05;
        const a = fr * .0012 + scrollY * .0006 + mx * .9, ca = Math.cos(a), sa = Math.sin(a);
        g.clearRect(0, 0, W, H);
        g.fillStyle = g.strokeStyle = col;
        const pts = P.map(p => {
            p.y += p.v; if (p.y > 1) p.y = -1; if (p.y < -1) p.y = 1;
            const x = p.x * ca - p.z * sa, z = p.x * sa + p.z * ca, f = 1 / (2 - z);
            return { x: W / 2 + x * f * W * .62, y: H / 2 + p.y * f * H * .62, f };
        });
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            for (let j = i + 1; j < pts.length; j++) {
                const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
                if (d < 140) { g.globalAlpha = (1 - d / 140) * .3 * p.f * 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); }
            }
            g.globalAlpha = .35 + p.f * .5;
            g.beginPath(); g.arc(p.x, p.y, 1 + p.f * 2.4, 0, 6.283); g.fill();
        }
        requestAnimationFrame(draw);
    };
    draw();
}

/* ===== mouse effects: cursor glow, hero scene, card tilt + glare, magnetic buttons ===== */
if (fine) {
    const glow = $(".cursor-glow"), scene = $(".scene");
    addEventListener("mousemove", e => {
        glow.style.left = e.clientX + "px";
        glow.style.top = e.clientY + "px";
        scene.style.transform = `rotateX(${(e.clientY / innerHeight - .5) * -24}deg) rotateY(${(e.clientX / innerWidth - .5) * 24}deg)`;
    });
    $$("[data-tilt]").forEach(card => {
        const img = $(".project-image", card);
        card.addEventListener("mousemove", e => {
            const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            card.style.transform = `rotateY(${(px - .5) * 7}deg) rotateX(${(.5 - py) * 7}deg) translateZ(10px)`;
            const ir = img.getBoundingClientRect();
            img.style.setProperty("--gx", ((e.clientX - ir.left) / ir.width) * 100 + "%");
            img.style.setProperty("--gy", ((e.clientY - ir.top) / ir.height) * 100 + "%");
        });
        card.addEventListener("mouseleave", () => card.style.transform = "");
    });
    $$(".magnetic").forEach(el => {
        el.addEventListener("mousemove", e => {
            const r = el.getBoundingClientRect();
            el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
        });
        el.addEventListener("mouseleave", () => el.style.transform = "");
    });
}

/* ===== accent colour picker ===== */
const accentWrap = $(".accent-wrap"), swatches = $$(".accent-pop button");
const setAccent = a => {
    root.dataset.accent = a;
    save("accent", a);
    swatches.forEach(b => b.classList.toggle("on", b.dataset.accent === a));
};
swatches.forEach(b => b.addEventListener("click", () => setAccent(b.dataset.accent)));
$("#accentBtn").addEventListener("click", e => { e.stopPropagation(); accentWrap.classList.toggle("open"); });
document.addEventListener("click", e => { if (!accentWrap.contains(e.target)) accentWrap.classList.remove("open"); });
setAccent(root.dataset.accent || "aurora");

/* ===== projects: favourites, search, filters ===== */
const cards = $$(".project-card"), chips = $$(".chip");
const searchEl = $("#search"), infoEl = $("#resultInfo"), emptyEl = $("#empty");
let favs = [], filter = "all", query = "";
try { favs = JSON.parse(localStorage.getItem("favs") || "[]"); } catch (e) {}

cards.forEach(card => {
    const title = $("h2", card).textContent.trim();
    const type = $(".project-type", card).textContent;
    const tags = $$(".tags span", card).map(t => t.textContent).join(" ");
    card.dataset.cat = /JAVASCRIPT/i.test(type) ? "js" : "web";
    card.dataset.full = $(".project-btn.alt", card) ? "1" : "";
    card.dataset.game = /GAME/i.test(type) ? "1" : "";
    card.dataset.text = (title + " " + $("p", card).textContent + " " + type + " " + tags).toLowerCase();
    card._title = title;
    const fav = document.createElement("button");
    fav.className = "fav"; fav.type = "button";
    fav.setAttribute("aria-label", "Save " + title + " to favorites");
    fav.textContent = "♥";
    fav.classList.toggle("on", favs.includes(title));
    fav.addEventListener("click", e => {
        e.preventDefault(); e.stopPropagation();
        const on = !fav.classList.contains("on");
        fav.classList.toggle("on", on);
        favs = on ? [...new Set([...favs, title])] : favs.filter(t => t !== title);
        save("favs", JSON.stringify(favs));
        applyFilters();
    });
    $(".project-image", card).append(fav);
});

const matches = c => {
    if (filter === "web" && c.dataset.cat !== "web") return false;
    if (filter === "js" && c.dataset.cat !== "js") return false;
    if (filter === "full" && !c.dataset.full) return false;
    if (filter === "game" && !c.dataset.game) return false;
    if (filter === "fav" && !favs.includes(c._title)) return false;
    return !query || c.dataset.text.includes(query);
};
function applyFilters() {
    let shown = 0;
    cards.forEach(c => {
        const show = matches(c), wasHidden = c.classList.contains("is-hidden");
        c.classList.toggle("is-hidden", !show);
        if (show) {
            c.dataset.side = shown % 2; /* rows alternate left / right among the visible ones */
            shown++;
            if (wasHidden) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
        }
    });
    const n = { all: cards.length, web: 0, js: 0, full: 0, game: 0, fav: 0 };
    cards.forEach(c => { n[c.dataset.cat]++; if (c.dataset.full) n.full++; if (c.dataset.game) n.game++; if (favs.includes(c._title)) n.fav++; });
    chips.forEach(ch => $("b", ch).textContent = n[ch.dataset.filter]);
    infoEl.textContent = `Showing ${shown} of ${cards.length} projects`;
    emptyEl.hidden = shown > 0;
    emptyEl.textContent = filter === "fav" && !query
        ? "No favorites yet. Tap the ♥ on any project to save it here."
        : "No projects match your search.";
}
chips.forEach(ch => ch.addEventListener("click", () => {
    filter = ch.dataset.filter;
    chips.forEach(c => c.classList.toggle("on", c === ch));
    applyFilters();
}));
searchEl.addEventListener("input", () => { query = searchEl.value.trim().toLowerCase(); applyFilters(); });
applyFilters();

/* ===== back to top ===== */
const toTop = $("#toTop");
addEventListener("scroll", () => toTop.classList.toggle("show", scrollY > 700), { passive: true });
toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));

/* ===== keyboard: / search · T theme · Esc clear ===== */
addEventListener("keydown", e => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); searchEl.focus(); }
    else if (e.key === "Escape") {
        accentWrap.classList.remove("open");
        if (typing || query) { searchEl.value = ""; query = ""; applyFilters(); searchEl.blur(); }
    }
    else if ((e.key === "t" || e.key === "T") && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) themeBtn.click();
});
