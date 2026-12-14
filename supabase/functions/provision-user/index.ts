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

    const body = await req.json();
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { displayName: body.displayName },
      app_metadata: { role: body.role },
    });

    if (createErr || !created.user) {
      throw new Error(createErr?.message ?? "Failed to create auth user.");
    }

    const uid = created.user.id;
    try {
      const { error: userErr } = await adminClient.from("users").insert({
        uid,
        display_name: body.displayName,
        email: body.email,
        role: body.role,
        phone: body.phone ?? "",
        is_active: true,
      });
      if (userErr) throw new Error(userErr.message);

      if (body.role === "student" && body.studentProfile) {
        const { error: stuErr } = await adminClient.from("students").insert({
          student_id: uid,
          uid,
          display_name: body.displayName,
          email: body.email,
          usn: String(body.studentProfile.usn).toUpperCase(),
          department_id: body.studentProfile.departmentId,
          course_id: body.studentProfile.courseId,
          academic_year_id: body.studentProfile.academicYearId,
          semester_id: body.studentProfile.semesterId,
          section_id: body.studentProfile.sectionId,
          admission_year: body.studentProfile.admissionYear,
          status: "active",
        });
        if (stuErr) throw new Error(stuErr.message);
      }

      if (body.role === "teacher" && body.teacherProfile) {
        const { error: tchErr } = await adminClient.from("teachers").insert({
          teacher_id: uid,
          uid,
          display_name: body.displayName,
          email: body.email,
          employee_id: String(body.teacherProfile.employeeId).toUpperCase(),
          department_id: body.teacherProfile.departmentId,
          assigned_subject_ids: [],
          status: "active",
        });
        if (tchErr) throw new Error(tchErr.message);
      }

      const { error: auditErr } = await adminClient.from("audit_logs").insert({
        actor_uid: callerProfile.uid,
        actor_email: callerProfile.email,
        actor_role: callerProfile.role,
        action: "PROVISION_USER",
        resource_type: "users",
        resource_id: uid,
        after_summary: { email: body.email, role: body.role, displayName: body.displayName },
      });
      if (auditErr) throw new Error(auditErr.message);
    } catch (insertErr) {
      await adminClient.auth.admin.deleteUser(uid).catch(() => {});
      throw insertErr;
    }

    return new Response(JSON.stringify({ uid, role: body.role, email: body.email }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Provisioning failed." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
