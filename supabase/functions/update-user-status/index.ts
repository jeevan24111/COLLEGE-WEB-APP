import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

    const authHeader = req.headers.get("Authorization") ?? "";
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: authData, error: authErr } = await callerClient.auth.getUser();
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: "Authentication required." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerProfile } = await adminClient
      .from("users")
      .select("uid, email, role, is_active")
      .eq("uid", authData.user.id)
      .single();

    if (!callerProfile?.is_active || callerProfile.role !== "admin") {
      return new Response(JSON.stringify({ error: "Active admin role required." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { targetUid, isActive, role, displayName, phone } = await req.json();
    const { data: existing } = await adminClient
      .from("users")
      .select("is_active, role, display_name")
      .eq("uid", targetUid)
      .single();

    if (!existing) {
      throw new Error("Target user profile does not exist.");
    }

    if (typeof isActive === "boolean" || role || displayName) {
      const { error: authUpdErr } = await adminClient.auth.admin.updateUserById(targetUid, {
        ban_duration: typeof isActive === "boolean" ? (isActive ? "none" : "876000h") : undefined,
        app_metadata: role ? { role } : undefined,
        user_metadata: displayName ? { displayName } : undefined,
      });
      if (authUpdErr) throw new Error(authUpdErr.message);
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof isActive === "boolean") updates.is_active = isActive;
    if (role) updates.role = role;
    if (displayName) updates.display_name = displayName;
    if (typeof phone === "string") updates.phone = phone;

    const { error: userUpdErr } = await adminClient.from("users").update(updates).eq("uid", targetUid);
    if (userUpdErr) throw new Error(userUpdErr.message);

    if (typeof isActive === "boolean") {
      const status = isActive ? "active" : "inactive";
      const { error: stuUpdErr } = await adminClient
        .from("students")
        .update({ status })
        .eq("uid", targetUid);
      if (stuUpdErr) throw new Error(stuUpdErr.message);

      const { error: tchUpdErr } = await adminClient
        .from("teachers")
        .update({ status })
        .eq("uid", targetUid);
      if (tchUpdErr) throw new Error(tchUpdErr.message);
    }

    await adminClient.from("audit_logs").insert({
      actor_uid: callerProfile.uid,
      actor_email: callerProfile.email,
      actor_role: callerProfile.role,
      action: "UPDATE_USER",
      resource_type: "users",
      resource_id: targetUid,
      before_summary: existing,
      after_summary: {
        is_active: typeof isActive === "boolean" ? isActive : existing.is_active,
        role: role ?? existing.role,
        display_name: displayName ?? existing.display_name,
      },
    });

    return new Response(JSON.stringify({ uid: targetUid, updated: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Update failed." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
