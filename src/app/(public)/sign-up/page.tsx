import AuthShell from "@/components/Auth/AuthShell";
import SignUpForm from "@/components/Auth/SignUpForm";
import { getActiveSession } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Sign Up",
  description: "Create your Lumiwalls account",
});

const SignUpPage = async () => {
  const session = await getActiveSession();
  if (session) {
    redirect(session.user.role === "admin" ? "/admin" : "/browse");
  }

  return (
    <AuthShell
      title="Create Account ✨"
      description="Join Lumiwalls to curate boards and share high-resolution wallpapers."
      footer={
        <p>
          Already have an account?{" "}
          <Link
            href="/"
            className="text-primary font-medium underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      }>
      <SignUpForm />
    </AuthShell>
  );
};

export default SignUpPage;
