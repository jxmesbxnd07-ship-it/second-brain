import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: Request) {
  try {
    const { userId } = await request.json();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: thoughts, error } = await supabase
      .from("thoughts")
      .select("*")
      .eq("user_id", userId)
      .gte("created_at", sevenDaysAgo.toISOString())
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!thoughts || thoughts.length === 0) {
      return NextResponse.json({ error: "No thoughts this week" }, { status: 400 });
    }

    const categories: any = {};
    const moods: any = {};
    thoughts.forEach((t: any) => {
      categories[t.category] = (categories[t.category] || 0) + 1;
      const mood = (t.tags || [])[0] || "neutral";
      moods[mood] = (moods[mood] || 0) + 1;
    });

    const topCategory = Object.entries(categories).sort((a: any, b: any) => b[1] - a[1])[0];
    const topMood = Object.entries(moods).sort((a: any, b: any) => b[1] - a[1])[0];

    const recap = {
      date: new Date().toISOString(),
      total: thoughts.length,
      topCategory: topCategory?.[0] || "none",
      topMood: topMood?.[0] || "neutral",
      categories,
      moods,
      topThoughts: thoughts.slice(0, 10).map(t => ({
        title: t.title,
        summary: t.summary,
        category: t.category,
        mood: (t.tags || [])[0] || "neutral",
        tags: t.tags || [],
        date: t.created_at,
      })),
    };

    return NextResponse.json({ success: true, recap });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}