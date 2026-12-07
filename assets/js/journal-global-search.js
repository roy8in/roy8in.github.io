(() => {
  "use strict";
  const root = document.getElementById("global-search");
  if (!root) return;
  const input = document.getElementById("global-search-input");
  const form = document.getElementById("global-search-form");
  const toggle = document.getElementById("global-search-toggle");
  const clear = document.getElementById("global-search-clear");
  const shortcut = document.getElementById("global-search-shortcut");
  const dropdown = document.getElementById("global-search-dropdown");
  const status = document.getElementById("global-search-status");
  const list = document.getElementById("global-search-list");
  const more = document.getElementById("global-search-more");
  const mobile = window.matchMedia("(max-width: 760px)");
  const normalize = (text) => String(text || "").normalize("NFKC").toLowerCase();
  let indexPromise;
  let results = [];
  let active = -1;
  let request = 0;
  let timer;
  let composing = false;
  shortcut.textContent = /Mac|iPhone|iPad/.test(navigator.platform || "") ? "⌘ K" : "Ctrl K";

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(root.dataset.index, { credentials: "same-origin" })
        .then((response) => {
          if (!response.ok) throw new Error("Search index unavailable");
          return response.json();
        })
        .then((data) => data.map((post) => ({
          title: String(post.title || ""),
          url: String(post.url || ""),
          category: (post.categories || []).join(" · "),
          titleKey: normalize(post.title),
          metaKey: normalize([...(post.categories || []), ...(post.tags || [])].join(" ")),
          descriptionKey: normalize(post.description),
          bodyKey: normalize(post.body)
        })).filter((post) => post.url.startsWith("/") && !post.url.startsWith("//")))
        .catch((error) => {
          indexPromise = null;
          throw error;
        });
    }
    return indexPromise;
  }

  function setOpen(open) {
    dropdown.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
    if (!open) {
      active = -1;
      input.removeAttribute("aria-activedescendant");
    }
  }

  function close() {
    request += 1;
    window.clearTimeout(timer);
    setOpen(false);
    root.classList.remove("is-expanded");
    toggle.setAttribute("aria-expanded", "false");
  }

  function focusSearch() {
    root.classList.add("is-expanded");
    toggle.setAttribute("aria-expanded", "true");
    input.focus();
    input.select();
  }

  function selectResult(position) {
    active = position;
    Array.from(list.children).forEach((option, i) => {
      option.setAttribute("aria-selected", String(i === active));
    });
    if (active >= 0) {
      const selected = list.children[active];
      input.setAttribute("aria-activedescendant", selected.id);
      selected.scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function render(matches, total, query) {
    results = matches;
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren();
    status.textContent = total ? total + (total === 1 ? " result" : " results") : "No results found.";
    matches.forEach((post, i) => {
      const option = document.createElement("li");
      option.id = "global-search-option-" + i;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      const title = document.createElement("span");
      title.className = "journal-result-title";
      title.textContent = post.title;
      option.appendChild(title);
      if (post.category) {
        const category = document.createElement("span");
        category.className = "journal-result-category";
        category.textContent = post.category;
        option.appendChild(category);
      }
      option.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse") event.preventDefault();
      });
      option.addEventListener("click", () => window.location.assign(post.url));
      list.appendChild(option);
    });
    more.href = root.dataset.searchPage + "?q=" + encodeURIComponent(query);
    more.hidden = total <= matches.length;
    setOpen(true);
  }

  async function search() {
    const query = input.value.trim();
    const token = ++request;
    clear.hidden = !query;
    if (!query) {
      results = [];
      list.replaceChildren();
      setOpen(false);
      return;
    }
    list.replaceChildren();
    results = [];
    active = -1;
    input.removeAttribute("aria-activedescendant");
    status.textContent = "Searching…";
    more.hidden = true;
    setOpen(true);
    try {
      const index = await loadIndex();
      if (token !== request || composing) return;
      const terms = normalize(query).split(/\s+/).filter(Boolean);
      const ranked = index.map((post, order) => {
        let score = 0;
        for (const term of terms) {
          const weight = (post.titleKey.includes(term) ? 12 : 0)
            + (post.metaKey.includes(term) ? 6 : 0)
            + (post.descriptionKey.includes(term) ? 3 : 0)
            + (post.bodyKey.includes(term) ? 1 : 0);
          if (!weight) return null;
          score += weight;
        }
        return { post, order, score };
      }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order);
      render(ranked.slice(0, 7).map((entry) => entry.post), ranked.length, query);
    } catch (error) {
      if (token !== request) return;
      status.textContent = "Search is unavailable.";
      more.href = root.dataset.searchPage + "?q=" + encodeURIComponent(query);
      more.hidden = false;
    }
  }

  function schedule() {
    window.clearTimeout(timer);
    request += 1;
    results = [];
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren();
    more.hidden = true;
    setOpen(false);
    clear.hidden = !input.value.trim();
    if (!composing && input.value.trim()) timer = window.setTimeout(search, 100);
  }

  input.addEventListener("input", schedule);
  input.addEventListener("compositionstart", () => { composing = true; });
  input.addEventListener("compositionend", () => { composing = false; schedule(); });
  input.addEventListener("focus", () => {
    if (input.value.trim()) schedule();
    else loadIndex().catch(() => {});
  });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing || composing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!results.length || dropdown.hidden) return;
      event.preventDefault();
      const next = event.key === "ArrowDown"
        ? (active + 1) % results.length
        : (active < 0 ? results.length - 1 : (active - 1 + results.length) % results.length);
      selectResult(next);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
      if (mobile.matches) toggle.focus();
      else input.blur();
    }
  });
  form.addEventListener("submit", (event) => {
    if (composing) { event.preventDefault(); return; }
    if (!input.value.trim()) { event.preventDefault(); return; }
    if (active >= 0 && results[active] && !dropdown.hidden) {
      event.preventDefault();
      window.location.assign(results[active].url);
    } else if (results.length === 1 && !dropdown.hidden) {
      event.preventDefault();
      window.location.assign(results[0].url);
    }
  });
  toggle.addEventListener("click", () => {
    if (root.classList.contains("is-expanded")) close();
    else focusSearch();
  });
  clear.addEventListener("click", () => { input.value = ""; schedule(); input.focus(); });
  document.addEventListener("pointerdown", (event) => {
    if (!root.contains(event.target)) close();
  });
  root.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !root.contains(event.relatedTarget)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.altKey) {
      event.preventDefault();
      focusSearch();
    } else if (event.key === "Escape" && root.contains(document.activeElement)) {
      close();
    }
  });
  mobile.addEventListener("change", () => close());
})();
