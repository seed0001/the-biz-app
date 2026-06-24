"use client";
import Sidebar from "./Sidebar";

export default function AppShell({
  children,
  businessName,
}: {
  children: React.ReactNode;
  businessName?: string | null;
}) {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar businessName={businessName} />
      <main style={{
        marginLeft: "var(--sidebar-width)",
        flex: 1,
        padding: "32px",
        maxWidth: "calc(100vw - var(--sidebar-width))",
        overflowX: "hidden",
      }}>
        {children}
      </main>
    </div>
  );
}
