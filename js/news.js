(() => {
  const app = window.siAmigo;
  if (!app) return;
  const grid = document.querySelector("#news-grid");
  const articleEl = document.querySelector("#article-content");
  let articles = [];

  async function loadNews() {
    try {
      const sb = await app.getClient();
      const { data, error } = await sb.from("articles").select("*").eq("published", true).order("created_at", { ascending:false });
      if (error) throw error;
      articles = data || [];
      renderNews();
    } catch (error) {
      if (grid) grid.innerHTML = `<div class="empty notice error">${app.escapeHTML(error.message)}</div>`;
    }
  }
  function renderNews(query="") {
    if (!grid) return;
    const list = articles.filter(a => `${a.title} ${a.content}`.toLowerCase().includes(query.toLowerCase()));
    grid.innerHTML = list.map(a => `<article class="card project-card reveal"><img src="${app.escapeHTML(a.image_url || "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80")}" alt=""><div class="project-card-body"><h3>${app.escapeHTML(a.title)}</h3><p>${app.escapeHTML(a.content.slice(0,180))}...</p><div class="meta">${app.formatDate(a.created_at)}</div><a class="btn btn-ghost" href="article.html?slug=${encodeURIComponent(a.slug)}">לקריאת הכתבה</a></div></article>`).join("") || `<div class="empty">לא נמצאו כתבות.</div>`;
  }
  document.querySelector("#news-search")?.addEventListener("input", e => renderNews(e.target.value));

  async function loadArticle() {
    if (!articleEl) return;
    const slug = new URLSearchParams(location.search).get("slug");
    if (!slug) return articleEl.innerHTML = "<h1>כתבה לא נמצאה</h1>";
    try {
      const sb = await app.getClient();
      const { data, error } = await sb.from("articles").select("*").eq("slug", slug).eq("published", true).single();
      if (error) throw error;
      articleEl.innerHTML = `<p class="eyebrow">${app.formatDate(data.created_at)}</p><h1>${app.escapeHTML(data.title)}</h1>${data.image_url ? `<img src="${app.escapeHTML(data.image_url)}" alt="">` : ""}<div>${app.escapeHTML(data.content).replace(/\n/g,"<br>")}</div>`;
      document.title = `${data.title} – סי אמיגו`;
      loadComments(sb, data.id);
    } catch (error) { articleEl.innerHTML = `<div class="notice error">${app.escapeHTML(error.message)}</div>`; }
  }
  async function loadComments(sb, articleId) {
    const { data } = await sb.from("article_comments").select("body,created_at").eq("article_id", articleId).order("created_at", { ascending:false });
    document.querySelector("#comments-list").innerHTML = (data || []).map(c => `<article class="timeline-item"><p>${app.escapeHTML(c.body)}</p><div class="meta">${app.formatDate(c.created_at)}</div></article>`).join("") || "<p>אין תגובות עדיין.</p>";
  }
  const commentForm = document.querySelector("#comment-form");
  commentForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const sb = await app.getClient();
      const { data:{ user } } = await sb.auth.getUser();
      if (!user) return location.href = "login.html";
      const slug = new URLSearchParams(location.search).get("slug");
      const { data:article } = await sb.from("articles").select("id").eq("slug", slug).single();
      const { error } = await sb.from("article_comments").insert({ article_id:article.id, user_id:user.id, body:new FormData(commentForm).get("body") });
      if (error) throw error;
      commentForm.reset();
      loadComments(sb, article.id);
    } catch (error) { app.notify(error.message, "error"); }
  });
  document.querySelector("#share-article")?.addEventListener("click", async () => {
    if (navigator.share) await navigator.share({ title:document.title, url:location.href });
    else { await navigator.clipboard.writeText(location.href); app.notify("הקישור הועתק", "success"); }
  });
  loadNews();
  loadArticle();
})();
