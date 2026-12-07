/* DOLBi project page: renders data/content.json into index.html */
(() => {
  "use strict";

  const CONTENT_URL = "data/content.json";
  const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- small helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const bind = (name) => $$(`[data-bind="${name}"]`);

  function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "style") node.style.cssText = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  const text = (name, value) => bind(name).forEach((el) => { el.textContent = value ?? ""; });

  const ICONS = {
    paper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>',
    quote: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h4v4H7zM7 11c0 3-1 5-3 6M15 7h4v4h-4zM15 11c0 3-1 5-3 6"/></svg>',
  };

  /* Wrap the acronym's initials inside the full title, in order (D, O, L, Bi). */
  function titleWithInitials(title, initials) {
    const frag = document.createDocumentFragment();
    let k = 0;
    for (const part of title.split(/([\s-]+)/)) {
      const ini = initials[k];
      if (ini && part.startsWith(ini)) {
        frag.append(h("span", { class: "ini" }, ini), part.slice(ini.length));
        k += 1;
      } else {
        frag.append(part);
      }
    }
    return frag;
  }

  /* Object-space glyph: object 0, object 1, the line between them, the anchor frame at its midpoint. */
  function anchorGlyph() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 360 60");
    svg.setAttribute("class", "anchor-glyph");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `
      <line class="link" x1="22" y1="40" x2="338" y2="40"/>
      <line class="tick" x1="96" y1="34" x2="92" y2="46"/><line class="tick" x1="101" y1="34" x2="97" y2="46"/>
      <line class="tick" x1="263" y1="34" x2="259" y2="46"/><line class="tick" x1="268" y1="34" x2="264" y2="46"/>
      <line class="ax ax-z" x1="180" y1="40" x2="180" y2="8"/>
      <line class="ax ax-x" x1="180" y1="40" x2="214" y2="40"/>
      <line class="ax ax-y" x1="180" y1="40" x2="203" y2="20"/>
      <rect class="obj0" x="10" y="28" width="24" height="24" rx="5"/>
      <rect class="obj1" x="326" y="28" width="24" height="24" rx="12"/>`;
    return svg;
  }

  /* ---------- videos: load and play only while on screen ---------- */
  const videoObserver = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        for (const e of entries) {
          const v = e.target;
          if (e.isIntersecting) {
            if (!v.src && v.dataset.src) { v.src = v.dataset.src; }
            if (v.closest("[data-paused='true']")) continue;
            if (motionOK || v.dataset.userPlay === "1") v.play().catch(() => {});
          } else if (!v.paused) {
            v.pause();
          }
        }
      }, { rootMargin: "200px 0px", threshold: 0.2 })
    : null;

  function watchVideo(v) {
    if (videoObserver) videoObserver.observe(v);
    else { v.src = v.dataset.src; if (motionOK) v.play().catch(() => {}); }
  }

  function videoEl({ src, poster }, opts = {}) {
    const v = h("video", {
      muted: true, loop: true, playsinline: true, preload: "none",
      poster: poster || src.replace(/\.mp4$/, ".jpg"),
      "data-src": src,
      "aria-label": opts.label || null,
      disablepictureinpicture: true,
    });
    v.muted = true;
    return v;
  }

  function frame(media, { label, ratio, fit, extraClass, speed } = {}) {
    const cls = ["frame", ratio === "4:3" ? "frame--43" : "", ratio === "16:10" ? "frame--1610" : "", fit === "contain" ? "frame--contain" : "", extraClass || ""].filter(Boolean).join(" ");
    const box = h("div", { class: cls });
    if (media.type === "image") {
      box.append(h("img", { src: media.src, alt: media.alt || "", loading: "lazy", decoding: "async", style: media.focus ? `object-position:${media.focus}` : null }));
    } else {
      const v = videoEl(media, { label });
      if (media.focus) v.style.objectPosition = media.focus;   // which part of the frame to keep when cropped
      box.append(v);
      if (!motionOK) {
        box.classList.add("is-paused");
        const btn = h("button", { class: "play", type: "button", "aria-label": `Play ${label || "video"}`, html: ICONS.play });
        btn.addEventListener("click", () => {
          v.dataset.userPlay = "1";
          if (!v.src) v.src = v.dataset.src;
          v.play().then(() => box.classList.remove("is-paused")).catch(() => {});
        });
        box.append(btn);
      }
      watchVideo(v);
    }
    if (label) box.append(h("span", { class: "frame__label" }, label));
    if (speed) box.append(h("span", { class: "frame__speed", title: `Played at ${speed.replace("×", "")}× speed`, "aria-label": `Played at ${speed.replace("×", "")} times speed` }, speed));
    return box;
  }

  /* ---------- tabs with arrow-key navigation ---------- */
  function tabs(container, items, onSelect, idPrefix) {
    const buttons = items.map((item, i) =>
      h("button", {
        class: "tab", type: "button", role: "tab", id: `${idPrefix}-tab-${item.id}`,
        "aria-selected": i === 0 ? "true" : "false", tabindex: i === 0 ? "0" : "-1",
        onclick: () => select(i),
      }, item.name)
    );
    container.replaceChildren(...buttons);
    container.addEventListener("keydown", (e) => {
      const i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === "ArrowRight") j = (i + 1) % buttons.length;
      if (e.key === "ArrowLeft") j = (i - 1 + buttons.length) % buttons.length;
      if (e.key === "Home") j = 0;
      if (e.key === "End") j = buttons.length - 1;
      if (j != null) { e.preventDefault(); select(j); buttons[j].focus(); }
    });
    function select(i) {
      buttons.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      onSelect(i, buttons[i].id);
    }
    select(0);
  }

  function barList(rows, max = 100) {
    const list = h("ul", { class: "bars" });
    for (const r of rows) {
      const li = h("li", { class: `bar${r.ours ? " bar--ours" : ""}` },
        h("span", { class: "bar__name" }, r.name, r.sub ? h("small", {}, r.sub) : null, r.badge ? h("span", { class: "badge" }, r.badge) : null),
        h("span", { class: "bar__track", role: "img", "aria-label": `${typeof r.name === "string" ? r.name : ""} ${r.value}%` }, h("span", { class: "bar__fill" })),
        h("span", { class: "bar__val" }, `${r.value.toFixed(1)}%`)
      );
      list.append(li);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        $(".bar__fill", li).style.setProperty("--w", `${(r.value / max) * 100}%`);
      }));
    }
    return list;
  }


  /* ---------- sections ---------- */
  function renderMeta(c) {
    const { meta } = c;
    document.title = meta.acronym;   // browser tab shows just "DOLBi"

    // one "key" per initial (D, O, L, Bi), pressed in turn forever
    const keys = (meta.highlight || []).join("") === meta.acronym ? meta.highlight : [...meta.acronym];
    const acr = h("span", {});
    keys.forEach((k, i) => acr.append(h("span", { class: "ac", style: `--i:${i};--n:${keys.length}` }, k)));
    bind("acronym").forEach((el) => { el.replaceChildren(...acr.childNodes); el.after(anchorGlyph()); });

    // the full title, split into lines after `titleBreakAfter` (e.g. "...Learning / for Bimanual...")
    bind("fullTitle").forEach((el) => {
      const cut = meta.titleBreakAfter ? meta.title.indexOf(meta.titleBreakAfter) : -1;
      if (cut < 0) { el.replaceChildren(titleWithInitials(meta.title, meta.highlight)); return; }
      const end = cut + meta.titleBreakAfter.length;
      const first = meta.title.slice(0, end), second = meta.title.slice(end).trim();
      const used = meta.highlight.filter((ini) => first.split(/[\s-]+/).some((w) => w.startsWith(ini)));
      el.replaceChildren(
        h("span", { class: "hero__line" }, titleWithInitials(first, used)),
        h("span", { class: "hero__line" }, titleWithInitials(second, meta.highlight.slice(used.length)))
      );
    });
    bind("acronymMark").forEach((el) => el.replaceChildren(titleWithInitials(meta.acronym, [meta.acronym])));
    bind("venue").forEach((el) => {
      const v = meta.venue;
      if (!v) { el.remove(); return; }
      if (typeof v === "string") { el.textContent = v; return; }
      el.replaceChildren(h("span", { class: "venue" }, h("b", { class: "venue__tag" }, v.short), h("span", { class: "venue__name" }, v.full)));
    });

    bind("authors").forEach((ul) => {
      ul.replaceChildren(...meta.authors.map((a) =>
        h("li", {},
          a.url ? h("a", { href: a.url, target: "_blank", rel: "noopener" }, a.name) : a.name,
          a.equal ? h("sup", { class: "equal", "aria-label": meta.equalNote || "equal contribution" }, "*") : null)
      ));
      const notes = [];
      if (meta.affiliations?.length) notes.push(h("p", { class: "hero__affil" }, meta.affiliations.join(", ")));
      if (meta.authors.some((a) => a.equal)) notes.push(h("p", { class: "hero__equal" }, h("sup", {}, "*"), meta.equalNote || "Equal contribution"));
      ul.after(...notes);
    });

    bind("links").forEach((box) => {
      box.replaceChildren(...meta.links.map((l) => {
        const inner = `${ICONS[l.icon] || ""}<span>${l.label}</span>`;
        // BibTeX: opens the citation popup
        if (l.action === "bibtex") {
          return h("button", { class: "btn", type: "button", "aria-haspopup": "dialog", html: inner, onclick: () => openBibtex(c.bibtex) });
        }
        // real link
        if (l.url) {
          const isAnchor = l.url.startsWith("#");
          return h("a", { class: "btn", href: l.url, target: isAnchor ? null : "_blank", rel: isAnchor ? null : "noopener", html: inner });
        }
        // not released yet: URL becomes /# and a "Coming soon" popup opens
        return h("a", {
          class: "btn", href: "#", "aria-haspopup": "dialog", html: inner,
          onclick: (e) => {
            e.preventDefault();
            history.replaceState(null, "", `${location.pathname}${location.search}#`);
            openModal(meta.comingSoonTitle || "Coming soon", h("p", { class: "modal__text" }, l.soon || `${l.label} is coming soon.`));
          },
        });
      }));
    });

    text("footer", c.footer);
  }

  function renderHero(c) {
    bind("heroVideos").forEach((grid) => {
      grid.replaceChildren(...c.hero.videos.map((v) => {
        const tile = h("div", { class: "hero__tile" }, videoEl(v), v.label ? h("span", {}, v.label) : null);
        watchVideo($("video", tile));
        return tile;
      }));
    });
  }

  function renderPipeline(c) {
    const p = c.pipeline;
    text("pipelineTitle", p.title);
    bind("pipeline").forEach((ol) => {
      ol.replaceChildren(...p.steps.map((s) =>
        h("li", { class: "pipeline__step" },
          h("h3", {}, h("span", {}, s.title)),
          frame(s.media, { fit: s.media.fit || (s.media.type === "image" ? "contain" : null) }),
          h("p", {}, s.text))
      ));
    });
  }

  function renderOverview(c) {
    const o = c.overview;
    text("overviewTitle", o.title);
    bind("overview").forEach((box) => {
      const f = h("div", { class: "frame" });
      if (o.youtube) {
        f.append(h("iframe", {
          src: `https://www.youtube-nocookie.com/embed/${o.youtube}?rel=0`,
          title: `${c.meta.acronym} overview video`,
          allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: true, loading: "lazy",
        }));
      } else {
        f.append(h("video", { controls: true, preload: "none", playsinline: true, poster: o.poster, src: o.src, "aria-label": `${c.meta.acronym} overview video` }));
      }
      box.replaceChildren(f);
    });
  }

  function renderAbstract(c) {
    text("abstractTitle", c.abstract.title);
    bind("abstract").forEach((el) => el.replaceChildren(...c.abstract.paragraphs.map((t) => h("p", {}, t))));
  }

  function renderFigure(name, fig) {
    bind(name).forEach((el) => {
      const img = h("div", { class: "figure__img" }, h("img", { src: fig.src, alt: fig.alt, loading: "lazy", decoding: "async" }));
      el.replaceChildren(img);
      if (fig.caption) el.append(h("figcaption", {}, fig.caption));
    });
  }

  function renderMethod(c) {
    const m = c.method;
    text("methodTitle", m.title);
    renderFigure("methodFigure", m.figure);
    bind("methodPoints").forEach((dl) => {
      dl.replaceChildren(...m.points.map((p) => h("div", {}, h("dt", {}, p.title), h("dd", {}, p.text))));
    });
  }

  function renderDemos(c) {
    const d = c.demos;
    text("demosTitle", d.title);
    text("demosText", d.text);
    text("wildTitle", d.wildTitle);
    text("wildText", d.wildText);
    bind("demosTracked").forEach((g) => g.replaceChildren(...d.tracked.map((v) => frame(v, { label: v.task, ratio: "4:3" }))));
    bind("demosWild").forEach((g) => g.replaceChildren(...d.wild.map((v) => frame(v))));
  }

  function renderRealWorld(c) {
    const r = c.realWorld;
    text("realTitle", r.title);

    const panel = bind("taskPanel")[0];
    const tabBox = bind("taskTabs")[0];

    tabs(tabBox, r.tasks, (i, tabId) => {
      const t = r.tasks[i];
      panel.setAttribute("aria-labelledby", tabId);

      const stage = h("div", {});
      const show = (k) => {
        const f = frame(t.videos[k], { label: `Rollout ${k + 1} of ${t.videos.length}`, speed: r.speed });
        stage.replaceChildren(f);
        $$(".thumb", thumbs).forEach((b, j) => b.setAttribute("aria-pressed", String(j === k)));
      };
      const thumbs = h("div", { class: "task__thumbs" },
        t.videos.map((v, k) => h("button", { class: "thumb", type: "button", "aria-pressed": "false", "aria-label": `Show rollout ${k + 1}`, onclick: () => show(k) },
          h("img", { src: v.poster, alt: "", loading: "lazy" })))
      );

      const rows = r.methods.map((m) => ({ name: m.name, value: t.success[m.id], ours: m.id === "dolbi" }));
      panel.replaceChildren(
        h("div", {}, stage, thumbs),
        h("div", {},
          h("p", { class: "task__summary" }, t.summary),
          h("p", { class: "panel-label" }, "Milestones"),
          h("ol", { class: "milestones" }, t.milestones.map((m) => h("li", {}, m))),
          h("p", { class: "panel-label" }, "Success rate over 125 episodes"),
          barList(rows),
          h("p", { class: "task__score" }, `DOLBi normalized milestone score: ${t.score.toFixed(3)}`)
        )
      );
      show(0);
    }, "task");
  }

  function renderCross(c) {
    const x = c.crossEmbodiment;
    const tasks = c.realWorld.tasks;
    text("crossTitle", x.title);
    const panel = bind("crossPanel")[0];

    tabs(bind("crossTabs")[0], x.configs, (i, tabId) => {
      const cfg = x.configs[i];
      panel.setAttribute("aria-labelledby", tabId);
      panel.replaceChildren(
        h("div", { class: "cross__intro" },
          h("p", { class: "cross__desc" }, cfg.description)
        ),
        h("div", { class: "cross__grid" },
          tasks.map((t) => {
            const base = cfg.videos[t.id];
            return h("div", { class: "cross__cell" },
              frame({ src: `${base}.mp4`, poster: `${base}.jpg` }, { label: null, speed: x.speed }),
              h("div", { class: "cross__meta" },
                h("b", {}, t.name),
                h("span", {}, `${cfg.success[t.id].toFixed(1)}%`)));
          })
        )
      );
    }, "cross");
  }

  function renderSimulation(c) {
    const s = c.simulation;
    text("simTitle", s.title);
    text("simText", s.text);
    if (s.figure) renderFigure("simFigure", s.figure);
    else bind("simFigure").forEach((el) => el.remove());
    if (s.videos?.length) {
      bind("simVideos").forEach((g) => {
        g.hidden = false;
        g.replaceChildren(
          ...s.videos.map((v) =>
            h("figure", { class: "sim-cell" },
              frame(v, { ratio: "16:10", label: null }),
              h("figcaption", {}, h("span", {}, v.task), v.success != null ? h("b", {}, `${v.success.toFixed(1)}%`) : null))
          ),
          s.videosNote ? h("p", { class: "sim-videos__note" }, s.videosNote) : null
        );
      });
    }
    bind("simChart").forEach((box) => {
      const rows = s.rows.map((r) => ({
        name: r.name,
        sub: `${r.cameras} camera${r.cameras > 1 ? "s" : ""}`,
        badge: r.actionFree ? "no robot actions" : null,
        value: r.value,
        ours: r.actionFree,
      }));
      box.replaceChildren(
        h("p", { class: "panel-label" }, s.chartTitle),
        barList(rows),
        h("p", { class: "simchart__legend" }, "Baselines are trained on expert robot action demonstrations.")
      );
    });
  }

  /* The waving robot loops forever: it is a 2-second greeting, so it plays even without autoplay elsewhere. */
  function renderClosing(c) {
    const cl = c.closing;
    if (!cl) { $(".closing")?.remove(); return; }
    text("closingTitle", cl.title);
    bind("closingVideo").forEach((box) => {
      const v = h("video", {
        src: cl.video.src, poster: cl.video.poster, muted: true, loop: true, autoplay: true,
        playsinline: true, preload: "auto", "aria-label": cl.video.alt || "", disablepictureinpicture: true,
      });
      v.muted = true;
      v.addEventListener("ended", () => { v.currentTime = 0; v.play().catch(() => {}); });
      box.replaceChildren(v);
      v.play().catch(() => {});
    });
  }

  function renderRest(c) {
    if (c.limitations) { text("limTitle", c.limitations.title); text("limText", c.limitations.text); }
    else $("#limitations")?.remove();
    text("bibtex", c.bibtex);
    const copy = $("#copy-bib");
    copy?.addEventListener("click", () => copyText(c.bibtex, copy, $(".section .bibtex code")));
  }

  /* ---------- clipboard ---------- */
  async function copyText(value, button, codeEl) {
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(value);
      button.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(codeEl);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      button.textContent = "Selected, press Ctrl+C";
    }
    setTimeout(() => { button.textContent = label; }, 2000);
  }

  /* ---------- popup (native <dialog>: Esc, focus trap, backdrop) ---------- */
  const modal = $("#modal");
  let lastFocus = null;
  function openModal(title, ...content) {
    if (!modal) return;
    lastFocus = document.activeElement;
    $("#modal-title").textContent = title;
    $("#modal-body").replaceChildren(...content);
    modal.classList.toggle("modal--wide", content.some((n) => n.classList?.contains("bibtex")));
    if (typeof modal.showModal === "function") modal.showModal();
    else modal.setAttribute("open", "");
    $(".modal__close", modal).focus();
  }
  function closeModal() {
    if (!modal) return;
    if (typeof modal.close === "function") modal.close(); else modal.removeAttribute("open");
  }
  if (modal) {
    $(".modal__close", modal).addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); }); // backdrop
    modal.addEventListener("close", () => { lastFocus?.focus?.(); });
  }

  function openBibtex(bib) {
    const code = h("code", {}, bib);
    const copyBtn = h("button", { class: "btn btn--ghost btn--sm", type: "button" }, "Copy BibTeX");
    copyBtn.addEventListener("click", () => copyText(bib, copyBtn, code));
    openModal("BibTeX", h("pre", { class: "bibtex" }, code), h("div", { class: "modal__actions" }, copyBtn));
  }

  /* ---------- one play/pause button per section (controls every clip in it) ---------- */
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';
  function sectionToggles() {
    $$(".playtoggle").forEach((btn) => {
      const section = btn.closest("section");
      const inView = (v) => { const r = v.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
      const render = () => {
        const paused = section.dataset.paused === "true";
        btn.innerHTML = `${paused ? ICONS.play : PAUSE_ICON}<span>${paused ? "Play videos" : "Pause videos"}</span>`;
      };
      btn.addEventListener("click", () => {
        const paused = section.dataset.paused !== "true";
        section.dataset.paused = String(paused);
        $$("video", section).forEach((v) => {
          if (paused) { v.pause(); return; }
          if (!v.src && v.dataset.src) v.src = v.dataset.src;
          v.dataset.userPlay = "1";
          if (inView(v)) v.play().then(() => v.closest(".frame")?.classList.remove("is-paused")).catch(() => {});
        });
        render();
      });
      section.dataset.paused = String(!motionOK);  // reduced-motion visitors start paused
      render();
    });
  }

  /* ---------- top bar ---------- */
  function topbar() {
    const bar = $("#topbar");
    const hero = $(".hero");
    const onScroll = () => bar.classList.toggle("is-solid", window.scrollY > hero.offsetHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const links = $$(".topbar__nav a");
    const map = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          links.forEach((a) => a.classList.remove("is-current"));
          map.get(e.target.id)?.classList.add("is-current");
        }
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- boot ---------- */
  async function init() {
    let content;
    try {
      const res = await fetch(CONTENT_URL, { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      content = await res.json();
    } catch (err) {
      console.error("Could not load content.json:", err);
      $("#load-error").hidden = false;
      return;
    }
    renderMeta(content);
    renderHero(content);
    renderPipeline(content);
    renderOverview(content);
    renderAbstract(content);
    renderMethod(content);
    renderDemos(content);
    renderRealWorld(content);
    renderCross(content);
    renderSimulation(content);
    renderRest(content);
    renderClosing(content);
    sectionToggles();
    topbar();
  }

  init();
})();
