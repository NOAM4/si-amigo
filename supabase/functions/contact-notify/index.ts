import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  try {
    const payload = await req.json();
    if (payload.website) return new Response(JSON.stringify({ ok:true }), { headers:{...corsHeaders,"Content-Type":"application/json"} });
    const required = ["full_name","email","subject","message"];
    if (required.some(k => typeof payload[k] !== "string" || payload[k].trim().length < 2)) {
      return new Response(JSON.stringify({ error:"נתונים חסרים" }), { status:400, headers:{...corsHeaders,"Content-Type":"application/json"} });
    }
    if (payload.message.length > 5000 || payload.email.length > 180) {
      return new Response(JSON.stringify({ error:"נתונים אינם תקינים" }), { status:400, headers:{...corsHeaders,"Content-Type":"application/json"} });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error } = await supabase.from("contact_messages").insert({
      full_name:payload.full_name.trim(), email:payload.email.trim(), phone:payload.phone?.trim() || null,
      subject:payload.subject.trim(), message:payload.message.trim()
    });
    if (error) throw error;

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const adminEmail = Deno.env.get("ADMIN_EMAIL");
    if (resendKey && adminEmail) {
      await fetch("https://api.resend.com/emails", {
        method:"POST",
        headers:{ Authorization:`Bearer ${resendKey}`, "Content-Type":"application/json" },
        body:JSON.stringify({
          from:"SI AMIGO <onboarding@resend.dev>", to:[adminEmail],
          subject:`פנייה חדשה: ${payload.subject}`,
          html:`<h2>פנייה חדשה מאתר SI AMIGO</h2><p><b>שם:</b> ${payload.full_name}</p><p><b>מייל:</b> ${payload.email}</p><p><b>טלפון:</b> ${payload.phone || "-"}</p><p>${payload.message}</p>`
        })
      });
    }
    return new Response(JSON.stringify({ ok:true }), { headers:{...corsHeaders,"Content-Type":"application/json"} });
  } catch (error) {
    return new Response(JSON.stringify({ error:"שליחת ההודעה נכשלה" }), { status:500, headers:{...corsHeaders,"Content-Type":"application/json"} });
  }
});
