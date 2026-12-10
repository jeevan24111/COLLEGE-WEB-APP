import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface StudentBatchItem {
  rowNumber: number;
  displayName: string;
  email: string;
  password: string;
  phone?: string;
  usn: string;
  departmentId: string;
  courseId: string;
  academicYearId: string;
  semesterId: string;
  sectionId: string;
  admissionYear: number;
}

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

    const body = (await req.json()) as { students?: StudentBatchItem[] };
    const items = Array.isArray(body.students) ? body.students : [];
    if (items.length === 0) {
      return new Response(JSON.stringify({ error: "No student records provided." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (items.length > 200) {
      return new Response(
        JSON.stringify({ error: "Maximum 200 students allowed per batch upload." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: Array<{
      rowNumber: number;
      email: string;
      usn: string;
      status: "created" | "failed";
      uid?: string;
      error?: string;
    }> = [];

    for (const item of items) {
      let createdUid: string | null = null;
      try {
        const email = String(item.email).trim().toLowerCase();
        const usn = String(item.usn).trim().toUpperCase();

        const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
          email,
          password: item.password,
          email_confirm: true,
          user_metadata: { displayName: item.displayName },
          app_metadata: { role: "student" },
        });
        if (createErr || !created.user) {
          throw new Error(createErr?.message ?? "Failed to create Auth identity.");
        }

        createdUid = created.user.id;

        const { error: userErr } = await adminClient.from("users").insert({
          uid: createdUid,
          display_name: item.displayName.trim(),
          email,
          role: "student",
          phone: item.phone ?? "",
          is_active: true,
        });
        if (userErr) throw new Error(userErr.message);

        const { error: stuErr } = await adminClient.from("students").insert({
          student_id: createdUid,
          uid: createdUid,
          display_name: item.displayName.trim(),
          email,
          usn,
          department_id: item.departmentId,
          course_id: item.courseId,
          academic_year_id: item.academicYearId,
          semester_id: item.semesterId,
          section_id: item.sectionId,
          admission_year: Number(item.admissionYear) || new Date().getFullYear(),
          status: "active",
        });
        if (stuErr) throw new Error(stuErr.message);

        results.push({
          rowNumber: item.rowNumber,
          email,
          usn,
          status: "created",
          uid: createdUid,
        });
      } catch (rowErr) {
        if (createdUid) {
          await adminClient.auth.admin.deleteUser(createdUid).catch(() => {});
        }
        results.push({
          rowNumber: item.rowNumber,
          email: item.email,
          usn: item.usn,
          status: "failed",
          error: rowErr instanceof Error ? rowErr.message : "Failed to provision student.",
        });
      }
    }

    const createdCount = results.filter((r) => r.status === "created").length;
    const failedCount = results.length - createdCount;

    if (createdCount > 0) {
      await adminClient.from("audit_logs").insert({
        actor_uid: callerProfile.uid,
        actor_email: callerProfile.email,
        actor_role: callerProfile.role,
        action: "BULK_PROVISION_STUDENTS",
        resource_type: "students",
        resource_id: `batch-${Date.now()}`,
        after_summary: {
          requestedCount: results.length,
          createdCount,
          failedCount,
        },
      });
    }

    return new Response(
      JSON.stringify({ createdCount, failedCount, results }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Bulk import failed." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
