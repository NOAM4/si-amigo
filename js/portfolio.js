(() => {
  const app = window.siAmigo;
  if (!app) return;
  const grid = document.querySelector("#portfolio-grid");
  const featured = document.querySelector("#featured-projects");
  let projects = [];
  const fallbackImage = "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=900&q=82";

  function card(project) {
    const link = project.project_url ? `<a class="btn btn-ghost" href="${app.safeUrl(project.project_url)}" target="_blank" rel="noopener">צפייה בפרויקט</a>` : "";
    return `<article class="card project-card reveal"><img src="${app.escapeHTML(project.image_url || fallbackImage)}" alt="${app.escapeHTML(project.title)}" loading="lazy"><div class="project-card-body"><span class="tag">${app.escapeHTML(project.category)}</span><h3>${app.escapeHTML(project.title)}</h3><p>${app.escapeHTML(project.description)}</p><div class="meta">${app.formatDate(project.project_date)}</div>${link}</div></article>`;
  }

  function render(filter="all") {
    const target = grid || featured;
    if (!target) return;
    const selected = filter === "all" ? projects : projects.filter(p => p.category === filter);
    target.innerHTML = selected.length ? selected.map(card).join("") : `<div class="empty">אין פרויקטים בקטגוריה זו.</div>`;
  }

  async function load() {
    try {
      const sb = await app.getClient();
      const { data, error } = await sb.from("projects").select("*").eq("published", true).order("project_date", { ascending:false });
      if (error) throw error;
      projects = data || [];
      render();
      if (featured) {
        featured.innerHTML = projects.slice(0,3).map(card).join("") || `<div class="empty">עוד פרויקטים בדרך.</div>`;
      }
    } catch (error) {
      const target = grid || featured;
      if (target) target.innerHTML = `<div class="empty notice error">${app.escapeHTML(error.message)}</div>`;
    }
  }

  document.querySelector("#portfolio-filters")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    document.querySelectorAll("[data-filter]").forEach(b => b.classList.toggle("active", b === btn));
    render(btn.dataset.filter);
  });
  load();
})();
