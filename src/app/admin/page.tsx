import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import { hasSession, isAdminConfigured } from "@/lib/admin/session";
import { loadAdminData } from "@/lib/admin/data";
import LoginScreen from "./LoginScreen";
import AdminApp from "./AdminApp";

export const metadata: Metadata = {
  title: "Studio Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  // The session is read per request, so it streams in behind this boundary.
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#F7F2E9]">
          <Loader2 className="size-6 animate-spin text-[#B45309]" aria-label="Loading" />
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  if (!(await hasSession())) return <LoginScreen configured={isAdminConfigured()} />;
  const data = await loadAdminData();
  return <AdminApp {...data} />;
}
