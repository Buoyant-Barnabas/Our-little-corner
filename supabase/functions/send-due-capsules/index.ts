// Supabase Edge Function: send-due-capsules
// Deploy with: supabase functions deploy send-due-capsules
// Set secrets: RESEND_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET
// Invoke from Supabase Cron with Authorization: Bearer <CRON_SECRET>.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const cronSecret = Deno.env.get("CRON_SECRET");
  const auth = req.headers.get("Authorization") || "";
  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resendKey = Deno.env.get("RESEND_API_KEY")!;
  const fromEmail = Deno.env.get("CAPSULE_FROM_EMAIL") || "Our Little Corner <capsules@your-verified-domain.com>";
  const supabase = createClient(supabaseUrl, serviceKey);

  const { data: due, error } = await supabase
    .from("capsule_letters")
    .select("id, recipient_email, recipient_name, body, capsules!inner(id,title,reveal_at,status)")
    .eq("delivery_status", "sealed")
    .lte("capsules.reveal_at", new Date().toISOString())
    .in("capsules.status", ["sealed", "processing"])
    .limit(50);

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  const results = [];
  for (const letter of due || []) {
    const subject = "A message from the past — your time capsule is ready";
    const safeBody = String(letter.body).replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
    const html = `<!doctype html><html><body style="margin:0;background:#f7f4ec;font-family:Arial,sans-serif;color:#203536;padding:32px 12px"><div style="max-width:620px;margin:auto;background:#fffdf8;border:1px solid #e8e5db;border-radius:18px;padding:34px"><p style="letter-spacing:3px;font-size:10px;color:#8a9b90">OUR LITTLE CORNER · TIME CAPSULE</p><h1 style="font-family:Georgia,serif;font-weight:normal;font-size:30px">A message from the past.</h1><p>Hello ${String(letter.recipient_name).replace(/</g,"&lt;")},</p><p>Someone left this letter for you. The time has come to open it.</p><div style="white-space:normal;line-height:1.8;background:#f7f4ec;padding:24px;border-radius:12px;margin:24px 0">${safeBody}</div><p style="color:#8a9b90;font-size:12px">With care,<br>Our Little Corner</p></div></body></html>`;

    const send = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromEmail, to: [letter.recipient_email], subject, html }),
    });
    const payload = await send.json();
    if (send.ok) {
      await supabase.from("capsule_letters").update({ delivery_status: "sent", sent_at: new Date().toISOString(), resend_id: payload.id }).eq("id", letter.id);
      results.push({ id: letter.id, sent: true });
    } else {
      await supabase.from("capsule_letters").update({ delivery_status: "failed" }).eq("id", letter.id);
      results.push({ id: letter.id, sent: false, error: payload.message || "Resend error" });
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});