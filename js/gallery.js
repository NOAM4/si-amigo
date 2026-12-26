(() => {
  const app = window.siAmigo;
  if (!app) return;
  const imageGrid = document.querySelector("#gallery-grid");
  const videoGrid = document.querySelector("#video-grid");
  const modal = document.querySelector("#gallery-modal");
  const modalContent = document.querySelector("#gallery-modal-content");

  function item(media) {
    const isVideo = media.media_type === "video";
    return `<article class="gallery-item reveal" data-media="${app.escapeHTML(media.url)}" data-kind="${isVideo ? "video":"image"}"><img src="${app.escapeHTML(media.thumbnail_url || media.url)}" alt="${app.escapeHTML(media.title)}" loading="lazy"></article>`;
  }

  async function load() {
    try {
      const sb = await app.getClient();
      const { data, error } = await sb.from("media").select("*").eq("published", true).order("created_at", { ascending:false });
      if (error) throw error;
      const media = data || [];
      if (imageGrid) imageGrid.innerHTML = media.filter(m => m.media_type !== "video").map(item).join("") || `<div class="empty">הגלריה מתעדכנת.</div>`;
      if (videoGrid) videoGrid.innerHTML = media.filter(m => m.media_type === "video").map(m => `<article class="card reveal"><video src="${app.escapeHTML(m.url)}" controls preload="metadata"></video><h3>${app.escapeHTML(m.title)}</h3></article>`).join("") || `<div class="empty">אין סרטונים עדיין.</div>`;
    } catch (error) {
      const target = imageGrid || videoGrid;
      if (target) target.innerHTML = `<div class="empty notice error">${app.escapeHTML(error.message)}</div>`;
    }
  }

  imageGrid?.addEventListener("click", e => {
    const selected = e.target.closest("[data-media]");
    if (!selected || !modalContent) return;
    modalContent.innerHTML = `<img src="${app.escapeHTML(selected.dataset.media)}" alt="">`;
    modal?.classList.add("open");
  });
  load();
})();
