import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-surface px-margin-mobile py-lg">
      <LoginForm />
    </main>
  );
}
