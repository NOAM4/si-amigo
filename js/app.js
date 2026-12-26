(() => {
  const config = window.SI_AMIGO_CONFIG || {};
  window.siAmigo = {
    config,
    isConfigured: () => config.supabaseUrl && !config.supabaseUrl.includes("YOUR_PROJECT") &&
      config.supabaseAnonKey && !config.supabaseAnonKey.includes("YOUR_SUPABASE"),
    escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[c]);
    },
    safeUrl(value) {
      const url = String(value ?? "").trim();
      return /^https?:\/\//i.test(url) ? url : "#";
    },
    notify(message, type="success") {
      const el = document.querySelector("#site-notice");
      if (!el) return;
      el.textContent = message;
      el.className = `notice ${type}`;
      el.hidden = false;
      setTimeout(() => { el.hidden = true; }, 6500);
    },
    async getClient() {
      if (!this.isConfigured()) throw new Error("יש להגדיר את פרטי Supabase בקובץ js/supabase-config.js");
      if (!window.supabase) throw new Error("ספריית Supabase לא נטענה");
      if (!window._siSupabase) window._siSupabase = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
      return window._siSupabase;
    },
    formatDate(value) {
      if (!value) return "";
      return new Intl.DateTimeFormat("he-IL", { dateStyle:"long" }).format(new Date(value));
    }
  };

  const theme = localStorage.getItem("si-theme") ||
    (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.dataset.theme = theme;
  const themeBtn = document.querySelector("#theme-toggle");
  if (themeBtn) themeBtn.textContent = theme === "light" ? "☾" : "☀";

  document.addEventListener("click", e => {
    if (e.target.closest("#theme-toggle")) {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("si-theme", next);
      e.target.closest("#theme-toggle").textContent = next === "light" ? "☾" : "☀";
    }
    if (e.target.closest("#menu-toggle")) document.querySelector(".nav-links")?.classList.toggle("open");
    if (e.target.closest(".modal-close") || e.target.classList.contains("modal")) {
      document.querySelector(".modal")?.classList.remove("open");
    }
  });

  document.querySelectorAll("[data-current]").forEach(link => {
    if (location.pathname.split("/").pop() === link.dataset.current) link.classList.add("active");
  });
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  }), { threshold:.12 });
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

  async function loadSocialLinks() {
    const container = document.querySelector("#social-links");
    if (!container || !window.siAmigo.isConfigured()) return;
    try {
      const sb = await window.siAmigo.getClient();
      const { data } = await sb.from("social_links").select("name,url").order("name");
      if (data?.length) container.innerHTML = data.map(link => `<a class="social-link" href="${window.siAmigo.safeUrl(link.url)}" target="_blank" rel="noopener" aria-label="${window.siAmigo.escapeHTML(link.name)}">${window.siAmigo.escapeHTML(link.name.charAt(0))}</a>`).join("");
    } catch (error) { console.error("טעינת קישורים נכשלה", error); }
  }
  loadSocialLinks();

  async function trackView() {
    try {
      const sb = await window.siAmigo.getClient();
      await sb.from("page_views").insert({ page:location.pathname.split("/").pop() || "index.html" });
    } catch (error) { console.error("רישום צפייה נכשל", error); }
  }
  trackView();

  const whatsapp = document.querySelector("#whatsapp-link");
  if (whatsapp && config.whatsappNumber) whatsapp.href = `https://wa.me/${config.whatsappNumber}`;
})();
