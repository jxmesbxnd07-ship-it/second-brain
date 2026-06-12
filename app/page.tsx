"use client";
import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import Groq from "groq-sdk";
import { motion, AnimatePresence } from "framer-motion";
import Globe3D from "./Globe3D";
import { catColors, catLabels, categories, detectMood } from "../lib/utils";

const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const groq = new Groq({ apiKey: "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", dangerouslyAllowBrowser: true });

const smooth = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.5 };
const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };
const pop = { initial: { opacity: 0, scale: 0.95, y: 10 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.95, y: 10 }, transition: smooth };
const catEmojis: any = { idea: "💡", task: "✅", person: "👤", business: "💼", feeling: "💭", note: "📝" };
const catBgColors: any = { idea: "rgba(212,184,150,0.10)", task: "rgba(140,181,168,0.10)", person: "rgba(168,152,196,0.10)", business: "rgba(196,154,140,0.10)", feeling: "rgba(212,160,184,0.10)", note: "rgba(154,154,154,0.08)" };

type Theme = { bg: string; surface: string; text: string; sub: string; border: string; cardBg: string; headerBg: string; inputBg: string; modalBg: string; globeBg: string; statBg: string };
const dark: Theme = { bg: "radial-gradient(ellipse at 40% 0%, #111128 0%, #0b0b1a 50%, #060612 100%)", surface: "#0f0f18", text: "#d8d8d8", sub: "rgba(255,255,255,0.3)", border: "rgba(255,255,255,0.03)", cardBg: "linear-gradient(150deg, rgba(22,22,40,0.5) 0%, rgba(18,18,34,0.55) 100%)", headerBg: "rgba(10,10,22,0.7)", inputBg: "rgba(18,18,36,0.45)", modalBg: "linear-gradient(155deg, rgba(26,26,44,0.95) 0%, rgba(20,20,34,0.98) 100%)", globeBg: "#0f0f18", statBg: "rgba(18,18,36,0.35)" };
const light: Theme = { bg: "linear-gradient(160deg, #f5f3f0 0%, #faf8f5 50%, #f0ede8 100%)", surface: "#faf8f5", text: "#2c2c2c", sub: "rgba(0,0,0,0.45)", border: "rgba(0,0,0,0.06)", cardBg: "linear-gradient(150deg, rgba(255,255,255,0.8) 0%, rgba(250,248,245,0.9) 100%)", headerBg: "rgba(255,255,255,0.7)", inputBg: "rgba(255,255,255,0.7)", modalBg: "linear-gradient(155deg, rgba(255,255,255,0.95) 0%, rgba(250,248,245,0.98) 100%)", globeBg: "#f5f3f0", statBg: "rgba(255,255,255,0.6)" };

function EditModal({ thought, onClose, onSave, theme }: { thought: any; onClose: () => void; onSave: (id: string, cat: string) => void; theme: Theme }) {
  const [cat, setCat] = useState(thought.category);
  return (
    <motion.div {...fade} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, backdropFilter: "blur(12px)" }} onClick={onClose}>
      <motion.div {...pop} onClick={e => e.stopPropagation()}
        style={{ background: theme.modalBg, borderRadius: "24px", padding: "30px", maxWidth: "420px", width: "90%", border: `1px solid ${theme.border}`, boxShadow: "0 40px 100px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
          <span style={{ fontSize: "20px" }}>✏️</span>
          <h3 style={{ fontWeight: 500, fontSize: "18px", color: theme.text, margin: 0 }}>Edit category</h3>
        </div>
        <p style={{ color: theme.sub, fontSize: "13px", marginBottom: "22px", marginLeft: "28px" }}>{thought.title || thought.raw_text?.slice(0, 70)}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "26px" }}>
          {categories.filter(c => c !== "all").map(c => (
            <motion.button key={c} onClick={() => setCat(c)} whileTap={{ scale: 0.93 }}
              style={{ padding: "9px 16px", borderRadius: "22px", border: cat === c ? `1.5px solid ${catColors[c]}` : `1px solid ${theme.border}`, fontSize: "13px", cursor: "pointer", background: cat === c ? catBgColors[c] : "transparent", color: cat === c ? catColors[c] : theme.sub, fontWeight: 500, display: "flex", alignItems: "center", gap: "5px" }}>
              <span>{catEmojis[c]}</span> {catLabels[c]}
            </motion.button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => { onSave(thought.id, cat); onClose(); }}
            style={{ flex: 1, padding: "11px", borderRadius: "14px", background: "rgba(99,102,241,0.15)", color: "#6366f1", border: "none", cursor: "pointer", fontWeight: 500, fontSize: "14px" }}>💾 Save</motion.button>
          <motion.button whileTap={{ scale: 0.94 }} onClick={onClose}
            style={{ flex: 1, padding: "11px", borderRadius: "14px", background: "transparent", color: theme.sub, border: `1px solid ${theme.border}`, cursor: "pointer", fontSize: "14px" }}>Cancel</motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function MoodBadge({ mood }: { mood: string }) {
  const data: any = { happy: { e: "😊", c: "#D4B896" }, anxious: { e: "😰", c: "#D4A0B8" }, sad: { e: "😢", c: "#8CB5A8" }, angry: { e: "😤", c: "#C49A8C" }, calm: { e: "😌", c: "#A898C4" }, hopeful: { e: "🌟", c: "#FFD700" }, tired: { e: "😴", c: "#9A9A9A" }, neutral: { e: "😐", c: "#8A8A8A" } };
  const d = data[mood] || data.neutral;
  return <span style={{ fontSize: "10px", padding: "3px 8px", borderRadius: "7px", background: `${d.c}12`, color: d.c, fontWeight: 500 }}>{d.e} {mood}</span>;
}

export default function Home() {
  const [thoughts, setThoughts] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [selectedThought, setSelectedThought] = useState<any>(null);
  const [editingThought, setEditingThought] = useState<any>(null);
  const [tab, setTab] = useState<"brain" | "dashboard">("brain");
  const [email, setEmail] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [userId, setUserId] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [voiceActive, setVoiceActive] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [sendingRecap, setSendingRecap] = useState(false);
  const [recapData, setRecapData] = useState<any>(null);

  const theme = darkMode ? dark : light;

  useEffect(() => {
    const s = localStorage.getItem("brain_crm_user");
    if (s) { const u = JSON.parse(s); setEmail(u.email); setUserId(u.id); setLoggedIn(true); loadData(u.id); }
    const p = localStorage.getItem("brain_pinned");
    if (p) setPinnedIds(JSON.parse(p));
    const t = localStorage.getItem("brain_theme");
    if (t === "light") setDarkMode(false);
  }, []);

  const toggleTheme = () => { const n = !darkMode; setDarkMode(n); localStorage.setItem("brain_theme", n ? "dark" : "light"); };
  const loadData = async (uid: string) => {
    const { data: t } = await supabase.from("thoughts").select("*").eq("user_id", uid).order("created_at", { ascending: false });
    const { data: c } = await supabase.from("contacts").select("*").eq("user_id", uid).order("created_at", { ascending: false });
    setThoughts(t || []); setContacts(c || []);
  };
  const handleLogin = async () => {
    if (!email.trim()) return;
    const { data: a } = await supabase.from("allowed_emails").select("email").eq("email", email.trim()).single();
    if (!a) { setMessage("🚫 Access denied."); return; }
    const { data: ex } = await supabase.from("profiles").select("id").eq("email", email.trim()).single();
    let pid;
    if (ex) pid = ex.id;
    else { const { data: np } = await supabase.from("profiles").insert({ email: email.trim() }).select("id").single(); pid = np?.id; }
    if (!pid) { setMessage("❌ Error."); return; }
    localStorage.setItem("brain_crm_user", JSON.stringify({ email: email.trim(), id: pid }));
    setEmail(email.trim()); setUserId(pid); setLoggedIn(true); loadData(pid);
  };
  const saveThought = async () => {
    if (!input.trim() || !loggedIn) return;
    setLoading(true);
    const mood = detectMood(input);
    const { data: thought } = await supabase.from("thoughts").insert({ user_id: userId, raw_text: input, tags: [mood] }).select().single();
    if (thought) {
      try {
        const ext = thoughts.slice(0, 8).map(t => ({ id: t.id, title: t.title }));
        const c = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "system", content: `Output ONLY JSON: {"title":"short title","summary":"brief summary","category":"idea/task/person/business/feeling/note","tags":["tag"]}. Existing: ${JSON.stringify(ext)}` }, { role: "user", content: input }],
          temperature: 0.3,
        });
        const txt = c.choices[0]?.message?.content || "{}";
        const m = txt.match(/\{[\s\S]*\}/);
        if (m) {
          const r = JSON.parse(m[0]);
          await supabase.from("thoughts").update({ title: r.title, summary: r.summary, category: r.category, tags: [mood, ...(r.tags || [])], ai_processed: true }).eq("id", thought.id);
          if (r.category === "person") {
            const nm = input.match(/(?:with|met|talked to|spoke with) ([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/);
            if (nm) await supabase.from("contacts").insert({ user_id: userId, name: nm[1], notes: "📝 " + input.slice(0, 100) });
          }
        }
      } catch (e) { console.error(e); }
    }
    loadData(userId); setInput(""); setLoading(false);
  };
  const togglePin = (id: string) => { const u = pinnedIds.includes(id) ? pinnedIds.filter(p => p !== id) : [...pinnedIds, id]; setPinnedIds(u); localStorage.setItem("brain_pinned", JSON.stringify(u)); };
  const updateCategory = async (id: string, cat: string) => { await supabase.from("thoughts").update({ category: cat }).eq("id", id); loadData(userId); };
  const startVoice = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) { alert("🎤 Voice needs Chrome."); return; }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR(); rec.continuous = false; rec.interimResults = false; rec.lang = "en-US";
    setVoiceActive(true); rec.start();
    rec.onresult = (e: any) => { setInput(prev => prev + " " + e.results[0][0].transcript); setVoiceActive(false); };
    rec.onerror = () => setVoiceActive(false);
  };
  const sendRecap = async () => {
    setSendingRecap(true);
    try {
      const res = await fetch("/api/send-recap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId }) });
      const data = await res.json();
      if (data.success) { setRecapData(data.recap); }
      else { alert("❌ " + (data.error || "Add some thoughts this week first!")); }
    } catch (e) { alert("❌ Error generating recap"); }
    setSendingRecap(false);
  };

  let display = thoughts;
  if (search.trim()) {
    const q = search.toLowerCase();
    display = thoughts.filter(t => (t.title || "").toLowerCase().includes(q) || (t.summary || "").toLowerCase().includes(q) || (t.raw_text || "").toLowerCase().includes(q) || (t.tags || []).some((tag: string) => tag.toLowerCase().includes(q)));
  }
  const filtered = filter === "all" ? display : display.filter(t => t.category === filter);
  const stats = categories.filter(c => c !== "all").map(c => ({ cat: c, count: thoughts.filter(t => t.category === c).length })).sort((a, b) => b.count - a.count);
  const moodCounts: any = {};
  thoughts.forEach(t => { const mood = (t.tags || [])[0] || "neutral"; moodCounts[mood] = (moodCounts[mood] || 0) + 1; });
  const topMood = Object.entries(moodCounts).sort((a: any, b: any) => b[1] - a[1])[0];

  const ThoughtModal = () => (
    <AnimatePresence>
      {selectedThought && (
        <motion.div {...fade} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(14px)" }} onClick={() => setSelectedThought(null)}>
          <motion.div {...pop} onClick={e => e.stopPropagation()}
            style={{ background: theme.modalBg, borderRadius: "24px", padding: "30px", maxWidth: "500px", width: "92%", border: `1px solid ${theme.border}`, boxShadow: "0 50px 120px rgba(0,0,0,0.3)", maxHeight: "82vh", overflow: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px", gap: "10px" }}>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: "10px", padding: "5px 11px", borderRadius: "8px", fontWeight: 500, background: catBgColors[selectedThought.category], color: catColors[selectedThought.category], display: "flex", alignItems: "center", gap: "4px" }}>{catEmojis[selectedThought.category]} {catLabels[selectedThought.category]}</span>
                <MoodBadge mood={(selectedThought.tags || [])[0] || "neutral"} />
              </div>
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                <motion.button whileTap={{ scale: 0.82 }} onClick={() => togglePin(selectedThought.id)}
                  style={{ background: "none", border: "none", cursor: "pointer", fontSize: "20px", padding: 0, color: pinnedIds.includes(selectedThought.id) ? "#FFD700" : theme.sub }}>{pinnedIds.includes(selectedThought.id) ? "⭐" : "☆"}</motion.button>
                <motion.button whileTap={{ scale: 0.88 }} onClick={() => { setSelectedThought(null); setEditingThought(selectedThought); }}
                  style={{ background: "none", border: "none", color: theme.sub, cursor: "pointer", fontSize: "13px", padding: "4px" }}>✏️</motion.button>
              </div>
            </div>
            <h2 style={{ fontWeight: 550, fontSize: "20px", color: theme.text, marginBottom: "10px" }}>{selectedThought.title || "Untitled"}</h2>
            <p style={{ color: theme.sub, lineHeight: "1.7", fontSize: "14px", marginBottom: "14px" }}>{selectedThought.summary || selectedThought.raw_text}</p>
            {selectedThought.tags?.length > 1 && (
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
                {selectedThought.tags.slice(1).map((tag: string) => <span key={tag} style={{ background: "rgba(0,0,0,0.04)", padding: "4px 10px", borderRadius: "7px", fontSize: "11px", color: theme.sub }}>#{tag}</span>)}
              </div>
            )}
            <div style={{ background: "rgba(0,0,0,0.03)", borderRadius: "12px", padding: "14px", marginBottom: "18px", border: `1px solid ${theme.border}` }}>
              <p style={{ color: theme.sub, fontSize: "12px", margin: 0, fontStyle: "italic" }}>"{selectedThought.raw_text}"</p>
            </div>
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => setSelectedThought(null)}
              style={{ padding: "11px", borderRadius: "14px", background: "rgba(99,102,241,0.1)", color: "#6366f1", border: "none", cursor: "pointer", width: "100%", fontWeight: 500, fontSize: "13px" }}>Close</motion.button>
          </motion.div>
        </motion.div>
      )}
      {editingThought && <EditModal thought={editingThought} onClose={() => setEditingThought(null)} onSave={updateCategory} theme={theme} />}
    </AnimatePresence>
  );

  const RecapModal = () => (
    <AnimatePresence>
      {recapData && (
        <motion.div {...fade} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(14px)" }} onClick={() => setRecapData(null)}>
          <motion.div {...pop} onClick={e => e.stopPropagation()}
            style={{ background: theme.modalBg, borderRadius: "24px", padding: "30px", maxWidth: "600px", width: "92%", border: `1px solid ${theme.border}`, boxShadow: "0 50px 120px rgba(0,0,0,0.3)", maxHeight: "82vh", overflow: "auto" }}>
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div style={{ fontSize: "40px", marginBottom: "8px" }}>🧠</div>
              <h2 style={{ fontWeight: 550, fontSize: "22px", color: theme.text, margin: "0 0 4px" }}>Weekly Recap</h2>
              <p style={{ color: theme.sub, fontSize: "13px" }}>{new Date(recapData.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
            <div style={{ display: "flex", gap: "12px", marginBottom: "24px" }}>
              <div style={{ flex: 1, background: "rgba(99,102,241,0.08)", padding: "16px", borderRadius: "14px", textAlign: "center" }}>
                <div style={{ fontSize: "28px", fontWeight: 600, color: "#6366f1" }}>{recapData.total}</div>
                <div style={{ fontSize: "11px", color: theme.sub }}>Thoughts</div>
              </div>
              <div style={{ flex: 1, background: "rgba(99,102,241,0.08)", padding: "16px", borderRadius: "14px", textAlign: "center" }}>
                <div style={{ fontSize: "28px", fontWeight: 600, color: "#D4B896" }}>{recapData.topMood}</div>
                <div style={{ fontSize: "11px", color: theme.sub }}>Top Mood</div>
              </div>
              <div style={{ flex: 1, background: "rgba(99,102,241,0.08)", padding: "16px", borderRadius: "14px", textAlign: "center" }}>
                <div style={{ fontSize: "28px", fontWeight: 600, color: "#A898C4" }}>{recapData.topCategory}</div>
                <div style={{ fontSize: "11px", color: theme.sub }}>Top Category</div>
              </div>
            </div>
            <h3 style={{ color: theme.text, fontSize: "15px", marginBottom: "12px" }}>📝 Top Thoughts</h3>
            {recapData.topThoughts.map((t: any, i: number) => (
              <div key={i} style={{ background: "rgba(0,0,0,0.02)", borderRadius: "12px", padding: "12px 16px", marginBottom: "8px", borderLeft: "3px solid #6366f1" }}>
                <div style={{ display: "flex", gap: "6px", marginBottom: "4px" }}>
                  <span style={{ fontSize: "10px", padding: "2px 7px", borderRadius: "5px", background: catBgColors[t.category], color: catColors[t.category] }}>{catEmojis[t.category]} {t.category}</span>
                  <MoodBadge mood={t.mood} />
                </div>
                <p style={{ fontWeight: 550, fontSize: "14px", color: theme.text, margin: "0 0 3px" }}>{t.title || "Untitled"}</p>
                <p style={{ fontSize: "12px", color: theme.sub, margin: 0 }}>{t.summary?.slice(0, 100)}</p>
              </div>
            ))}
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => setRecapData(null)}
              style={{ marginTop: "16px", padding: "11px", borderRadius: "14px", background: "rgba(99,102,241,0.1)", color: "#6366f1", border: "none", cursor: "pointer", width: "100%", fontWeight: 500, fontSize: "13px" }}>Close</motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (!loggedIn) {
    return (
      <div style={{ minHeight: "100vh", background: darkMode ? "radial-gradient(ellipse at 30% 20%, #141428 0%, #0a0a16 50%, #060610 100%)" : "linear-gradient(160deg, #f5f3f0 0%, #faf8f5 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', system-ui, sans-serif" }}>
        <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={smooth}
          style={{ background: darkMode ? "linear-gradient(160deg, rgba(24,24,42,0.9) 0%, rgba(16,16,28,0.95) 100%)" : "rgba(255,255,255,0.9)", padding: "52px 42px", borderRadius: "28px", textAlign: "center", maxWidth: "430px", width: "90%", border: `1px solid ${theme.border}`, boxShadow: "0 40px 100px rgba(0,0,0,0.15)" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>🧠</div>
          <h1 style={{ color: theme.text, fontSize: "26px", fontWeight: 550, marginBottom: "6px" }}>Second Brain</h1>
          <p style={{ color: theme.sub, marginBottom: "32px", fontSize: "15px" }}>Your intelligent thought companion ✨</p>
          {message && <p style={{ color: "#D4A0B8", fontSize: "13px", marginBottom: "14px" }}>{message}</p>}
          <input value={email} onChange={(e) => { setEmail(e.target.value); setMessage(""); }} onKeyDown={(e) => e.key === "Enter" && handleLogin()} placeholder="you@email.com"
            style={{ width: "100%", padding: "15px", borderRadius: "16px", border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: "15px", marginBottom: "14px", boxSizing: "border-box", textAlign: "center", outline: "none" }} />
          <motion.button whileTap={{ scale: 0.94 }} onClick={handleLogin}
            style={{ width: "100%", padding: "15px", borderRadius: "16px", background: "#6366f1", color: "white", border: "none", fontSize: "15px", fontWeight: 500, cursor: "pointer" }}>🚀 Enter</motion.button>
          <p style={{ color: theme.sub, fontSize: "11px", marginTop: "18px" }}>Invite-only · Private 🔒</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: theme.bg, color: theme.text, fontFamily: "'Inter', system-ui, sans-serif" }}>
      <header style={{ borderBottom: `1px solid ${theme.border}`, padding: "11px 30px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", background: theme.headerBg, backdropFilter: "blur(28px)", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span style={{ fontSize: "20px" }}>🧠</span>
          <h1 style={{ fontSize: "16px", fontWeight: 550, color: theme.text, margin: 0 }}>Second Brain</h1>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "12px", pointerEvents: "none" }}>🔍</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
              style={{ padding: "8px 14px 8px 34px", borderRadius: "12px", border: `1px solid ${theme.border}`, background: theme.inputBg, color: theme.text, fontSize: "12px", outline: "none", width: "150px" }} />
          </div>
          <div style={{ display: "flex", gap: "2px", background: theme.inputBg, borderRadius: "12px", padding: "3px", border: `1px solid ${theme.border}` }}>
            {(["brain", "dashboard"] as const).map(t => (
              <motion.button key={t} onClick={() => setTab(t)} whileTap={{ scale: 0.93 }}
                style={{ padding: "7px 18px", borderRadius: "10px", border: "none", fontSize: "12px", fontWeight: 500, cursor: "pointer", background: tab === t ? "rgba(99,102,241,0.1)" : "transparent", color: tab === t ? "#6366f1" : theme.sub }}>
                {t === "brain" ? "🧠 Brain" : "📊 Dashboard"}
              </motion.button>
            ))}
          </div>
          <motion.button whileTap={{ scale: 0.85 }} onClick={toggleTheme}
            style={{ padding: "7px 10px", borderRadius: "10px", border: `1px solid ${theme.border}`, fontSize: "16px", cursor: "pointer", background: "transparent" }}>
            {darkMode ? "☀️" : "🌙"}
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => { localStorage.removeItem("brain_crm_user"); setLoggedIn(false); }}
            style={{ padding: "7px 16px", borderRadius: "10px", border: `1px solid ${theme.border}`, fontSize: "11px", cursor: "pointer", background: "transparent", color: theme.sub }}>🚪 Log out</motion.button>
        </div>
      </header>

      <div style={{ padding: "26px 30px", maxWidth: "1160px", margin: "0 auto" }}>
        <AnimatePresence mode="wait">
          {tab === "brain" && (
            <motion.div key="brain" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                <textarea value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveThought(); } }}
                  placeholder="💭 What's on your mind? AI will organize it..."
                  rows={3}
                  style={{ flex: 1, background: theme.inputBg, border: `1px solid ${theme.border}`, borderRadius: "18px", padding: "18px", color: theme.text, fontSize: "15px", resize: "none", outline: "none", lineHeight: "1.65", fontFamily: "'Inter', system-ui, sans-serif" }} />
                <motion.button onClick={startVoice} whileTap={{ scale: 0.85 }}
                  animate={voiceActive ? { scale: [1, 1.14, 1] } : {}}
                  style={{ width: "50px", height: "50px", borderRadius: "16px", background: voiceActive ? "#D4A0B8" : theme.inputBg, border: `1px solid ${theme.border}`, color: voiceActive ? "white" : theme.sub, fontSize: "20px", cursor: "pointer", flexShrink: 0, marginBottom: "2px" }}>🎤</motion.button>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginTop: "-12px" }}>
                <motion.button onClick={saveThought} disabled={loading} whileTap={{ scale: 0.93 }}
                  style={{ padding: "11px 24px", borderRadius: "14px", background: loading ? theme.inputBg : "#6366f1", color: loading ? theme.sub : "white", border: "none", fontSize: "14px", fontWeight: 500, cursor: loading ? "default" : "pointer", display: "flex", alignItems: "center", gap: "6px" }}>
                  {loading ? "⏳ Processing..." : "💾 Save thought →"}
                </motion.button>
                <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                  {categories.map(cat => (
                    <motion.button key={cat} onClick={() => setFilter(cat)} whileTap={{ scale: 0.9 }}
                      style={{ padding: "6px 13px", borderRadius: "10px", border: `1px solid ${theme.border}`, fontSize: "11px", cursor: "pointer", background: filter === cat ? "rgba(99,102,241,0.1)" : "transparent", color: filter === cat ? "#6366f1" : theme.sub, fontWeight: 500, display: "flex", alignItems: "center", gap: "4px" }}>
                      {cat === "all" ? "📋 All" : `${catEmojis[cat]} ${catLabels[cat]}`}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div style={{ borderRadius: "20px", overflow: "hidden", background: theme.globeBg }}>
                <Globe3D thoughts={thoughts} onSelect={setSelectedThought} pinnedIds={pinnedIds} />
              </div>
              <ThoughtModal />
              <RecapModal />

              <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", padding: "14px 18px", background: theme.statBg, borderRadius: "16px", border: `1px solid ${theme.border}` }}>
                {[{ label: "Thoughts", value: thoughts.length, emoji: "🧠" }, ...stats.map((s: any) => ({ label: catLabels[s.cat], value: s.count, emoji: catEmojis[s.cat] })), { label: "Contacts", value: contacts.length, emoji: "👥" }, ...(topMood ? [{ label: "Mood", value: (topMood as any)[0], emoji: "🎭" }] : [])].map(item => (
                  <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ fontSize: "13px" }}>{item.emoji}</span>
                    <span style={{ fontWeight: 550, fontSize: "15px", color: theme.text }}>{item.value}</span>
                    <span style={{ fontSize: "11px", color: theme.sub }}>{item.label}</span>
                  </div>
                ))}
              </div>

              <h3 style={{ fontWeight: 500, fontSize: "14px", color: theme.sub, margin: 0 }}>📝 {search ? `Results (${filtered.length})` : "Recent thoughts"}</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "10px" }}>
                <AnimatePresence>
                  {filtered.map(t => (
                    <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.93 }} transition={{ duration: 0.18 }}
                      whileHover={{ y: -4 }} onClick={() => setSelectedThought(t)}
                      style={{ background: theme.cardBg, border: pinnedIds.includes(t.id) ? "1px solid rgba(255,215,0,0.3)" : `1px solid ${theme.border}`, borderRadius: "18px", padding: "20px", cursor: "pointer" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", alignItems: "center" }}>
                        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                          <span style={{ fontSize: "10px", padding: "4px 9px", borderRadius: "7px", fontWeight: 500, background: catBgColors[t.category], color: catColors[t.category], display: "flex", alignItems: "center", gap: "3px" }}>{catEmojis[t.category]} {catLabels[t.category]}</span>
                          <MoodBadge mood={(t.tags || [])[0] || "neutral"} />
                        </div>
                        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                          {pinnedIds.includes(t.id) && <span style={{ color: "#FFD700", fontSize: "12px" }}>⭐</span>}
                          <span style={{ fontSize: "10px", color: theme.sub }}>{t.created_at?.slice(0, 10)}</span>
                        </div>
                      </div>
                      <h3 style={{ fontSize: "15px", fontWeight: 550, margin: "0 0 6px", color: theme.text }}>{t.title || "Untitled"}</h3>
                      <p style={{ fontSize: "13px", color: theme.sub, lineHeight: "1.5", marginBottom: "10px" }}>{t.summary || t.raw_text?.slice(0, 80)}</p>
                      <div style={{ display: "flex", gap: "14px" }}>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); togglePin(t.id); }}
                          style={{ fontSize: "11px", color: pinnedIds.includes(t.id) ? "#FFD700" : theme.sub, background: "none", border: "none", cursor: "pointer", padding: 0 }}>{pinnedIds.includes(t.id) ? "⭐ Pinned" : "☆ Pin"}</motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); setEditingThought(t); }}
                          style={{ fontSize: "11px", color: theme.sub, background: "none", border: "none", cursor: "pointer", padding: 0 }}>✏️ Edit</motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={(e) => { e.stopPropagation(); supabase.from("thoughts").delete().eq("id", t.id).then(() => loadData(userId)); }}
                          style={{ fontSize: "11px", color: "rgba(255,100,100,0.5)", background: "none", border: "none", cursor: "pointer", padding: 0 }}>🗑️ Delete</motion.button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {tab === "dashboard" && (
            <motion.div key="dashboard" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <motion.button whileTap={{ scale: 0.93 }} onClick={sendRecap} disabled={sendingRecap}
                  style={{ padding: "10px 20px", borderRadius: "12px", background: "#6366f1", color: "white", border: "none", fontSize: "13px", fontWeight: 500, cursor: sendingRecap ? "default" : "pointer", display: "flex", alignItems: "center", gap: "6px", opacity: sendingRecap ? 0.7 : 1 }}>
                  {sendingRecap ? "⏳ Loading..." : "📬 Weekly Recap"}
                </motion.button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px" }}>
                {[{ label: "Total", value: thoughts.length, emoji: "🧠", color: "#6366f1" }, ...stats.map((s: any) => ({ label: catLabels[s.cat], value: s.count, emoji: catEmojis[s.cat], color: catColors[s.cat] })), { label: "Contacts", value: contacts.length, emoji: "👥", color: "#A898C4" }, ...(topMood ? [{ label: "Top Mood", value: (topMood as any)[0], emoji: "🎭", color: "#D4B896" }] : [])].map((item, i) => (
                  <motion.div key={item.label} initial={{ opacity: 0, scale: 0.82 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04, ...smooth }} whileHover={{ y: -4 }}
                    style={{ background: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: "18px", padding: "22px", textAlign: "center" }}>
                    <div style={{ fontSize: "16px", marginBottom: "6px" }}>{item.emoji}</div>
                    <div style={{ fontSize: "32px", fontWeight: 550, color: item.color }}>{item.value}</div>
                    <div style={{ color: theme.sub, fontSize: "12px", marginTop: "4px" }}>{item.label}</div>
                  </motion.div>
                ))}
              </div>
              <div>
                <h3 style={{ fontWeight: 500, fontSize: "15px", color: theme.sub, marginBottom: "14px" }}>👥 Contacts</h3>
                {contacts.length === 0 && <p style={{ color: theme.sub, fontSize: "13px" }}>AI creates contacts when it detects people ✨</p>}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "10px" }}>
                  {contacts.map(c => (
                    <motion.div key={c.id} whileHover={{ y: -3 }} style={{ background: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: "18px", padding: "18px", display: "flex", gap: "14px", alignItems: "center" }}>
                      <div style={{ width: "42px", height: "42px", borderRadius: "50%", background: "rgba(168,152,196,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", fontWeight: 550, color: "#A898C4" }}>{c.name?.[0]}</div>
                      <div style={{ flex: 1 }}><p style={{ fontWeight: 500, fontSize: "14px", margin: 0, color: theme.text }}>{c.name}</p></div>
                    </motion.div>
                  ))}
                </div>
              </div>
              <div>
                <h3 style={{ fontWeight: 500, fontSize: "15px", color: theme.sub, marginBottom: "16px" }}>📂 By category</h3>
                {categories.filter(c => c !== "all").map(cat => {
                  const items = thoughts.filter(t => t.category === cat);
                  if (items.length === 0) return null;
                  return (
                    <div key={cat} style={{ marginBottom: "20px" }}>
                      <h4 style={{ fontSize: "13px", fontWeight: 500, color: catColors[cat], marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>{catEmojis[cat]} {catLabels[cat]} · {items.length}</h4>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "8px" }}>
                        {items.map(t => (
                          <motion.div key={t.id} whileHover={{ y: -3 }} onClick={() => setSelectedThought(t)}
                            style={{ background: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: "15px", padding: "16px", cursor: "pointer" }}>
                            <p style={{ fontWeight: 550, fontSize: "13px", color: theme.text, margin: "0 0 4px" }}>{t.title || "Untitled"}</p>
                            <p style={{ fontSize: "11px", color: theme.sub }}>{t.summary?.slice(0, 65)}</p>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <ThoughtModal />
        <RecapModal />
      </div>
    </div>
  );
}