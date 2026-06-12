import type { Metadata } from "next";
export const metadata: Metadata = { title: "Second Brain CRM", description: "AI-powered thought organizer and CRM" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body style={{ margin: 0, padding: 0, background: "#0a0a14" }}>{children}</body></html>;
}