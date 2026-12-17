import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "NOT_CONFIGURED", message: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "UNAUTHORIZED", message: "Sign in required." }, { status: 401 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!serviceRoleKey || !supabaseUrl) {
    return NextResponse.json(
      {
        error: "SERVICE_KEY_MISSING",
        message: "SUPABASE_SERVICE_ROLE_KEY is required on the server to delete auth users.",
      },
      { status: 503 }
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { error } = await admin.auth.admin.deleteUser(userData.user.id);
  if (error) {
    return NextResponse.json({ error: "DELETE_FAILED", message: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
