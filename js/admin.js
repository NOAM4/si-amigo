(() => {
  const app = window.siAmigo;
  if (!app) return;
  const access = document.querySelector("#admin-access");
  const adminApp = document.querySelector("#admin-app");
  let sb;
  let editingProjectId = null;

  async function init() {
    try {
      sb = await app.getClient();
      const { data:{ user } } = await sb.auth.getUser();
      if (!user) throw new Error("נדרשת התחברות");
      const { data, error } = await sb.from("admin_users").select("role").eq("user_id", user.id).maybeSingle();
      if (error || !data) throw new Error("אין הרשאת מנהל");
      access.hidden = true;
      adminApp.hidden = false;
      loadAll();
    } catch (error) {
      access.textContent = error.message;
      access.classList.add("error");
    }
  }

  document.querySelectorAll(".admin-tab").forEach(tab => tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach(t => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".admin-panel").forEach(p => p.classList.toggle("active", p.id === `panel-${tab.dataset.tab}`));
  }));

  async function upload(file, bucket, prefix) {
    if (!file) return null;
    if (file.size > 10 * 1024 * 1024) throw new Error("גודל קובץ מותר הוא 10MB");
    const path = `${prefix}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
    const { error } = await sb.storage.from(bucket).upload(path, file, { cacheControl:"3600", upsert:false });
    if (error) throw error;
    return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  const projectForm = document.querySelector("#project-form");
  projectForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const data = new FormData(projectForm);
      const image_url = await upload(data.get("image_file"), "media", "projects");
      const payload = {
        title:data.get("title"), category:data.get("category"), description:data.get("description"),
        project_date:data.get("project_date"), project_url:data.get("project_url") || null, published:true
      };
      if (image_url) payload.image_url = image_url;
      const query = editingProjectId
        ? sb.from("projects").update(payload).eq("id", editingProjectId)
        : sb.from("projects").insert(payload);
      const { error } = await query;
      if (error) throw error;
      app.notify(editingProjectId ? "הפרויקט עודכן" : "הפרויקט פורסם", "success");
      editingProjectId = null;
      projectForm.querySelector("[type=submit]").textContent = "פרסום פרויקט";
      projectForm.reset();
      loadProjects();
    } catch (error) { app.notify(error.message, "error"); }
  });

  async function loadProjects() {
    const { data, error } = await sb.from("projects").select("*").order("project_date", { ascending:false });
    if (error) return app.notify(error.message, "error");
    document.querySelector("#project-list").innerHTML = data.length ? `<table><thead><tr><th>שם</th><th>קטגוריה</th><th>פעולות</th></tr></thead><tbody>${data.map(p => `<tr><td>${app.escapeHTML(p.title)}</td><td>${app.escapeHTML(p.category)}</td><td><button class="btn btn-ghost" data-edit-project="${p.id}">עריכה</button> <button class="btn btn-danger" data-delete-project="${p.id}">מחיקה</button></td></tr>`).join("")}</tbody></table>` : `<div class="empty">אין פרויקטים.</div>`;
  }
  document.querySelector("#project-list")?.addEventListener("click", async e => {
    const editBtn = e.target.closest("[data-edit-project]");
    if (editBtn) {
      const { data:project, error } = await sb.from("projects").select("*").eq("id", editBtn.dataset.editProject).single();
      if (error) return app.notify(error.message, "error");
      if (!project) return app.notify("הפרויקט לא נמצא", "error");
      editingProjectId = project.id;
      projectForm.elements.title.value = project.title;
      projectForm.elements.category.value = project.category;
      projectForm.elements.description.value = project.description;
      projectForm.elements.project_date.value = project.project_date;
      projectForm.elements.project_url.value = project.project_url || "";
      projectForm.querySelector("[type=submit]").textContent = "עדכון פרויקט";
      projectForm.scrollIntoView({ behavior:"smooth" });
      return;
    }
    const btn = e.target.closest("[data-delete-project]");
    if (!btn || !confirm("למחוק את הפרויקט?")) return;
    const { error } = await sb.from("projects").delete().eq("id", btn.dataset.deleteProject);
    if (error) app.notify(error.message, "error"); else { app.notify("הפרויקט נמחק", "success"); loadProjects(); }
  });

  const mediaForm = document.querySelector("#media-form");
  mediaForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const data = new FormData(mediaForm);
      const file = data.get("file");
      const media_type = data.get("media_type");
      const url = await upload(file, "media", media_type === "video" ? "videos" : "gallery");
      const { error } = await sb.from("media").insert({ title:data.get("title"), media_type, url, published:true });
      if (error) throw error;
      app.notify("המדיה הועלתה", "success");
      mediaForm.reset();
      loadMedia();
    } catch (error) { app.notify(error.message, "error"); }
  });

  async function loadMedia() {
    const { data, error } = await sb.from("media").select("*").order("created_at", { ascending:false });
    if (error) return app.notify(error.message, "error");
    document.querySelector("#media-list").innerHTML = data.map(m => `<article class="card"><h3>${app.escapeHTML(m.title)}</h3><p>${app.escapeHTML(m.media_type)}</p><button class="btn btn-danger" data-delete-media="${m.id}">מחיקה</button></article>`).join("") || `<div class="empty">אין מדיה.</div>`;
  }
  document.querySelector("#media-list")?.addEventListener("click", async e => {
    const btn = e.target.closest("[data-delete-media]");
    if (!btn || !confirm("למחוק את המדיה?")) return;
    const { error } = await sb.from("media").delete().eq("id", btn.dataset.deleteMedia);
    if (error) app.notify(error.message, "error"); else { app.notify("המדיה נמחקה", "success"); loadMedia(); }
  });

  async function loadMessages() {
    const { data, error } = await sb.from("contact_messages").select("*").order("created_at", { ascending:false });
    if (error) return app.notify(error.message, "error");
    document.querySelector("#message-list").innerHTML = data.length ? `<table><thead><tr><th>שם</th><th>מייל</th><th>נושא</th><th>תאריך</th></tr></thead><tbody>${data.map(m => `<tr><td>${app.escapeHTML(m.full_name)}</td><td>${app.escapeHTML(m.email)}</td><td>${app.escapeHTML(m.subject)}</td><td>${app.formatDate(m.created_at)}</td></tr>`).join("")}</tbody></table>` : `<div class="empty">אין פניות.</div>`;
  }

  const articleForm = document.querySelector("#article-form");
  articleForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const data = new FormData(articleForm);
      const image_url = await upload(data.get("image_file"), "media", "articles");
      const { error } = await sb.from("articles").insert({
        title:data.get("title"), slug:data.get("slug"), content:data.get("content"), image_url, published:true
      });
      if (error) throw error;
      app.notify("הכתבה פורסמה", "success");
      articleForm.reset();
    } catch (error) { app.notify(error.message, "error"); }
  });

  const linkForm = document.querySelector("#link-form");
  linkForm?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = new FormData(linkForm);
    const { error } = await sb.from("social_links").insert({ name:data.get("name"), url:data.get("url") });
    if (error) app.notify(error.message, "error"); else { app.notify("הקישור נשמר", "success"); linkForm.reset(); loadLinks(); }
  });
  async function loadLinks() {
    const { data } = await sb.from("social_links").select("*").order("name");
    document.querySelector("#link-list").innerHTML = (data || []).map(l => `<p><a href="${app.escapeHTML(l.url)}" target="_blank" rel="noopener">${app.escapeHTML(l.name)}</a></p>`).join("");
  }

  async function loadStats() {
    const [projects, messages, users, views] = await Promise.all([
      sb.from("projects").select("id", { count:"exact", head:true }),
      sb.from("contact_messages").select("id", { count:"exact", head:true }),
      sb.from("profiles").select("id", { count:"exact", head:true }),
      sb.from("page_views").select("id", { count:"exact", head:true })
    ]);
    document.querySelector("#stat-projects").textContent = projects.count ?? 0;
    document.querySelector("#stat-messages").textContent = messages.count ?? 0;
    document.querySelector("#stat-users").textContent = users.count ?? 0;
    document.querySelector("#stat-views").textContent = views.count ?? 0;
  }
  async function loadUsers() {
    const { data, error } = await sb.from("profiles").select("full_name,phone,updated_at").order("updated_at", { ascending:false });
    if (error) return app.notify(error.message, "error");
    document.querySelector("#user-list").innerHTML = data.length ? `<table><thead><tr><th>שם</th><th>טלפון</th><th>עדכון</th></tr></thead><tbody>${data.map(u => `<tr><td>${app.escapeHTML(u.full_name || "-")}</td><td>${app.escapeHTML(u.phone || "-")}</td><td>${app.formatDate(u.updated_at)}</td></tr>`).join("")}</tbody></table>` : `<div class="empty">אין משתמשים.</div>`;
  }
  function loadAll() { loadProjects(); loadMedia(); loadMessages(); loadLinks(); loadUsers(); loadStats(); }
  init();
})();
