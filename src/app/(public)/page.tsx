import AuthShell from "@/components/Auth/AuthShell";
import SignInForm from "@/components/Auth/SignInForm";
import { getActiveSession } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Sign In",
  description: "Sign in to your Lumiwalls account",
});

const HomePage = async () => {
  const session = await getActiveSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/browse");
  }

  return (
    <AuthShell
      title="Welcome Back 👋"
      description="Today is a new day for your screen. Sign in to explore Lumiwalls."
      footer={
        <p>
          Don&apos;t you have an account?{" "}
          <Link
            href="/sign-up"
            className="text-primary font-medium underline-offset-4 hover:underline">
            Sign up
          </Link>
        </p>
      }>
      <Suspense fallback={null}>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
};

export default HomePage;
