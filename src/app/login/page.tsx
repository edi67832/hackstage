import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-blush" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
