import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { nama, username, kode_operator, password, role, avatar_initials } = await req.json();

    // Validate unique username
    const { data: existingUsername } = await supabase
      .from("profiles").select("id").eq("username", username).single();
    if (existingUsername) throw new Error("Username sudah digunakan");

    // Validate unique kode_operator
    const { data: existingKode } = await supabase
      .from("profiles").select("id").eq("kode_operator", kode_operator).single();
    if (existingKode) throw new Error("Kode operator sudah digunakan");

    // Generate email from username (internal use only)
    const email = `${username}@kas.internal`;

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        nama,
        username,
        kode_operator,
        avatar_initials: avatar_initials || nama.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2),
      },
    });

    if (authError) throw authError;

    const userId = authData.user.id;

    // Update profile with username & kode_operator (trigger creates base profile)
    await supabase.from("profiles").update({
      username,
      kode_operator,
      nama,
      avatar_initials: avatar_initials || nama.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2),
    }).eq("user_id", userId);

    // Set role
    await supabase.from("user_roles").insert({ user_id: userId, role: role || "anggota" });

    return new Response(JSON.stringify({ success: true, userId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
