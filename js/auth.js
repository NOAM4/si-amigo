(() => {
  const app = window.siAmigo;
  if (!app) return;
  const currentPage = location.pathname.split("/").pop() || "index.html";
  const profileLinks = document.querySelectorAll("[data-auth-link]");
  const authNotice = document.querySelector("#auth-notice");

  async function client() {
    try { return await app.getClient(); }
    catch (error) {
      authNotice?.replaceChildren(Object.assign(document.createElement("div"), { className:"notice error", textContent:error.message }));
      throw error;
    }
  }

  async function updateNavigation() {
    let session = null;
    try {
      const sb = await app.getClient();
      ({ data:{ session } } = await sb.auth.getSession());
    } catch (error) { console.error("בדיקת התחברות נכשלה", error); }
    profileLinks.forEach(link => {
      link.hidden = !session;
      link.textContent = session ? "הפרופיל שלי" : "התחברות";
      link.href = session ? "profile.html" : "login.html";
    });
  }

  const loginForm = document.querySelector("#login-form");
  loginForm?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = new FormData(loginForm);
    try {
      const sb = await client();
      const { error } = await sb.auth.signInWithPassword({ email:data.get("email"), password:data.get("password") });
      if (error) throw error;
      location.href = "profile.html";
    } catch (error) { app.notify(error.message, "error"); }
  });

  const registerForm = document.querySelector("#register-form");
  registerForm?.addEventListener("submit", async e => {
    e.preventDefault();
    const data = new FormData(registerForm);
    if (data.get("password") !== data.get("password_confirm")) return app.notify("הסיסמאות אינן זהות", "error");
    try {
      const sb = await client();
      const { error } = await sb.auth.signUp({
        email:data.get("email"),
        password:data.get("password"),
        options:{ data:{ full_name:data.get("full_name") }, emailRedirectTo:`${app.config.siteUrl}/profile.html` }
      });
      if (error) throw error;
      app.notify("נרשמת בהצלחה. בדוק את האימייל לאימות החשבון.", "success");
      registerForm.reset();
    } catch (error) { app.notify(error.message, "error"); }
  });

  const resetForm = document.querySelector("#reset-form");
  resetForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const sb = await client();
      const { error } = await sb.auth.resetPasswordForEmail(new FormData(resetForm).get("email"), {
        redirectTo:`${app.config.siteUrl}/profile.html`
      });
      if (error) throw error;
      app.notify("קישור לאיפוס סיסמה נשלח לאימייל", "success");
    } catch (error) { app.notify(error.message, "error"); }
  });

  const profileForm = document.querySelector("#profile-form");
  async function loadProfile() {
    if (!profileForm) return;
    try {
      const sb = await app.getClient();
      const { data:{ user } } = await sb.auth.getUser();
      if (!user) return location.href = "login.html";
      profileForm.elements.email.value = user.email || "";
      profileForm.elements.full_name.value = user.user_metadata?.full_name || "";
      const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (data) {
        profileForm.elements.phone.value = data.phone || "";
        profileForm.elements.bio.value = data.bio || "";
      }
    } catch (error) { app.notify(error.message, "error"); }
  }
  profileForm?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const sb = await app.getClient();
      const { data:{ user } } = await sb.auth.getUser();
      const data = new FormData(profileForm);
      const { error } = await sb.from("profiles").upsert({
        id:user.id, full_name:data.get("full_name"), phone:data.get("phone"), bio:data.get("bio"),
        updated_at:new Date().toISOString()
      });
      if (error) throw error;
      await sb.auth.updateUser({ data:{ full_name:data.get("full_name") } });
      app.notify("הפרופיל עודכן בהצלחה", "success");
    } catch (error) { app.notify(error.message, "error"); }
  });

  document.querySelector("#logout-btn")?.addEventListener("click", async () => {
    try {
      const sb = await app.getClient();
      await sb.auth.signOut();
      location.href = "index.html";
    } catch (error) { app.notify(error.message, "error"); }
  });

  const avatarInput = document.querySelector("#avatar-input");
  avatarInput?.addEventListener("change", async () => {
    const file = avatarInput.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return app.notify("גודל התמונה המותר הוא 3MB", "error");
    try {
      const sb = await app.getClient();
      const { data:{ user } } = await sb.auth.getUser();
      const path = `${user.id}/${Date.now()}-${file.name}`;
      const { error:uploadError } = await sb.storage.from("avatars").upload(path, file, { upsert:false });
      if (uploadError) throw uploadError;
      const { data:{ publicUrl } } = sb.storage.from("avatars").getPublicUrl(path);
      await sb.from("profiles").upsert({ id:user.id, avatar_url:publicUrl, updated_at:new Date().toISOString() });
      document.querySelector("#avatar-preview").src = publicUrl;
      app.notify("תמונת הפרופיל עודכנה", "success");
    } catch (error) { app.notify(error.message, "error"); }
  });

  updateNavigation();
  loadProfile();
})();
