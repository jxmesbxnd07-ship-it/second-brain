import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

const resend = new Resend(process.env.RESEND_API_KEY!);

export async function POST(request: Request) {
  try {
    const { email, userId } = await request.json();
    
    const supabase = createRouteHandlerClient({ cookies });
    
    // Get last 7 days of thoughts
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const { data: thoughts } = await supabase
      .from("thoughts")
      .select("*")
      .eq("user_id", userId)
      .gte("created_at", sevenDaysAgo.toISOString())
      .order("created_at", { ascending: false });

    if (!thoughts || thoughts.length === 0) {
      return NextResponse.json({ error: "No thoughts this week" }, { status: 400 });
    }

    // Generate recap
    const categories: any = {};
    const moods: any = {};
    thoughts.forEach((t: any) => {
      categories[t.category] = (categories[t.category] || 0) + 1;
      const mood = (t.tags || [])[0] || "neutral";
      moods[mood] = (moods[mood] || 0) + 1;
    });

    const topCategory = Object.entries(categories).sort((a: any, b: any) => b[1] - a[1])[0];
    const topMood = Object.entries(moods).sort((a: any, b: any) => b[1] - a[1])[0];
    const topThoughts = thoughts.slice(0, 5);

    const html = `
      <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;background:#fafafa;border-radius:16px;overflow:hidden">
        <div style="background:#6366f1;padding:30px;text-align:center">
          <h1 style="color:white;margin:0;font-size:24px">🧠 Weekly Brain Recap</h1>
          <p style="color:rgba(255,255,255,0.8);margin:8px 0 0">${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <div style="padding:24px">
          <div style="display:flex;gap:16px;margin-bottom:24px">
            <div style="flex:1;background:white;padding:16px;border-radius:12px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.05)">
              <div style="font-size:32px;font-weight:bold;color:#6366f1">${thoughts.length}</div>
              <div style="color:#888;font-size:13px">Thoughts this week</div>
            </div>
            <div style="flex:1;background:white;padding:16px;border-radius:12px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.05)">
              <div style="font-size:32px;font-weight:bold;color:#D4B896">${topMood?.[0] || 'neutral'}</div>
              <div style="color:#888;font-size:13px">Top mood</div>
            </div>
            <div style="flex:1;background:white;padding:16px;border-radius:12px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.05)">
              <div style="font-size:32px;font-weight:bold;color:#A898C4">${topCategory?.[0] || 'none'}</div>
              <div style="color:#888;font-size:13px">Top category</div>
            </div>
          </div>
          <h2 style="color:#333;font-size:18px;margin-bottom:12px">📝 Top Thoughts</h2>
          ${topThoughts.map((t: any) => `
            <div style="background:white;padding:16px;border-radius:12px;margin-bottom:8px;box-shadow:0 2px 8px rgba(0,0,0,0.05)">
              <span style="background:#eee;padding:3px 8px;border-radius:6px;font-size:11px;color:#666">${t.category}</span>
              <h3 style="margin:8px 0 4px;color:#333;font-size:15px">${t.title || 'Untitled'}</h3>
              <p style="color:#888;font-size:13px;margin:0">${t.summary || t.raw_text?.slice(0, 100)}</p>
            </div>
          `).join('')}
          <div style="text-align:center;margin-top:24px;padding:16px;background:#f0f0ff;border-radius:12px">
            <p style="color:#6366f1;margin:0;font-weight:bold">See you next week! 🚀</p>
          </div>
        </div>
      </div>
    `;

    const { data, error } = await resend.emails.send({
      from: "Second Brain <onboarding@resend.dev>",
      to: [email],
      subject: `🧠 Your Weekly Brain Recap — ${thoughts.length} thoughts this week`,
      html,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}