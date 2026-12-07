(() => {
  "use strict";
  const input = document.getElementById("journal-search-input");
  const form = document.getElementById("journal-search-form");
  const status = document.getElementById("journal-search-status");
  if (!input || !form || !status) return;
  const initialQuery = new URLSearchParams(window.location.search).get("q");
  if (initialQuery) input.value = initialQuery;
  const normalize = (value) => value.normalize("NFKC").toLowerCase();
  const entries = Array.from(document.querySelectorAll("#journal-search-results [data-search]"))
    .map((element) => ({ element, text: normalize(element.dataset.search || "") }));
  const filter = () => {
    const terms = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    let count = 0;
    entries.forEach(({ element, text }) => {
      const match = terms.every((term) => text.includes(term));
      element.hidden = !match;
      if (match) count += 1;
    });
    status.textContent = count ? count + (count === 1 ? " article" : " articles") : "No articles found.";
  };
  input.addEventListener("input", filter);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    filter();
  });
  filter();
})();
