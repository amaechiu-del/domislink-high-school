(function (root) {
  const clean = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const keyFor = (level, curriculum, subject, topic) => [level, curriculum, subject, topic].map(clean).join("_");

  function fallbackCatalog(syllabus, quizzes, videos) {
    const entries = [];
    Object.entries(syllabus || {}).forEach(([level, curricula]) => Object.entries(curricula || {}).forEach(([curriculum, data]) => {
      Object.entries(data.subjects || {}).forEach(([subject, topics]) => (topics || []).forEach((topic) => {
        const id = keyFor(level, curriculum, subject, topic);
        entries.push({ id, level, curriculum, subject, topic,
          lesson: { path: "/lessons/" + id + ".html", available: false },
          quiz: { available: Boolean(quizzes && quizzes[id]), questionCount: Array.isArray(quizzes && quizzes[id]) ? quizzes[id].length : 0 },
          video: { available: Boolean(videos && videos[id]), url: videos && videos[id] || null } });
      }));
    }));
    return { generatedAt: null, entries, coverage: { syllabusTopics: entries.length } };
  }

  function render(container, catalog, filters) {
    if (!container) return;
    const selected = (catalog.entries || []).filter((entry) => !filters || (!filters.level || entry.level === filters.level) && (!filters.curriculum || entry.curriculum === filters.curriculum) && (!filters.subject || entry.subject === filters.subject));
    if (!selected.length) { container.innerHTML = "<p class=\"catalog-empty\">No catalog items are available for this selection.</p>"; return; }
    container.innerHTML = selected.slice(0, 24).map((entry) => {
      const lesson = entry.lesson && entry.lesson.available;
      const quiz = entry.quiz && entry.quiz.available;
      return `<article class="content-card" data-content-id="${entry.id}">
        <h4>${entry.topic}</h4><p>${entry.subject} · ${entry.level.toUpperCase()} · ${entry.curriculum.toUpperCase()}</p>
        <p class="content-status">${lesson ? "Lesson available offline" : "Lesson unavailable"} · ${quiz ? "Quiz available" : "Quiz unavailable"}</p>
        ${lesson ? `<a class="btn-secondary content-open" href="${entry.lesson.path}">Open lesson</a>` : `<span class="content-disabled">Open lesson unavailable</span>`}
      </article>`;
    }).join("");
  }

  async function init() {
    const container = document.getElementById("content-catalog");
    if (!container) return;
    let catalog;
    try { const response = await fetch("/content-catalog.json", { cache: "no-store" }); catalog = response.ok ? await response.json() : null; } catch {}
    if (!catalog) catalog = fallbackCatalog(root.syllabuses || {}, root.quizzes || {}, root.videos || {});
    root.DomisLinkContentCatalog = Object.freeze({ catalog, render });
    render(container, catalog);
  }
  root.DomisLinkContentCatalogLoader = { init, fallbackCatalog, render };
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
