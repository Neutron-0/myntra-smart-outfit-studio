import { NextResponse, connection } from "next/server";
import {
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET() {
  await connection();
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        user: null,
        error: "Supabase environment variables are not configured.",
      },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ configured: true, user: null, profile: null, fitProfile: null });
  }

  const [{ data: profile }, { data: fitProfile }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("fit_profiles").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  return NextResponse.json({
    configured: true,
    user: { id: user.id, email: user.email },
    profile: profile ?? null,
    fitProfile: fitProfile ?? null,
  });
}
