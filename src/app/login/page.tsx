import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { usesLocalDatabase } from "@/lib/server/supabase";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-wall" />}>
      <AuthForm mode="login" devLogin={usesLocalDatabase()} />
    </Suspense>
  );
}
