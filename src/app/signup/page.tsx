import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-blush" />}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
