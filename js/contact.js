(() => {
  const app = window.siAmigo;
  if (!app) return;
  const form = document.querySelector("#contact-form");
  const whatsapp = document.querySelector("#whatsapp-contact");
  if (whatsapp) whatsapp.href = `https://wa.me/${app.config.whatsappNumber}`;
  form?.addEventListener("submit", async e => {
    e.preventDefault();
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    button.textContent = "שולח...";
    try {
      const sb = await app.getClient();
      const data = new FormData(form);
      const payload = Object.fromEntries(data.entries());
      const { error } = await sb.functions.invoke("contact-notify", { body:payload });
      if (error) throw error;
      app.notify("ההודעה נשלחה בהצלחה. תודה!", "success");
      form.reset();
    } catch (error) {
      app.notify(error.message, "error");
    } finally {
      button.disabled = false;
      button.textContent = "שליחת הודעה";
    }
  });
})();
