import AuthShell from "@/components/Auth/AuthShell";
import { AUTH_PRIMARY_BUTTON_CLASS } from "@/components/Auth/authShared";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/shadcnui/alert";
import { buttonVariants } from "@/components/shadcnui/button";
import { getActiveSession } from "@/lib/auth/session";
import { createMetadata } from "@/lib/metadata";
import { cn } from "@/lib/utils";
import { ArrowLeftIcon, KeyRoundIcon, UserPlusIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = createMetadata({
  title: "Account Recovery",
  description: "Get help recovering access to your Lumiwalls account",
});

const ForgotPasswordPage = async () => {
  const session = await getActiveSession();
  if (session?.user) {
    redirect((session.user.role === "admin" ? "/admin" : "/browse") as Route);
  }

  return (
    <AuthShell
      title="Account Recovery"
      description="Reset your Lumiwalls access with an instance administrator.">
      <div className="flex w-full flex-col gap-5">
        <Alert className="border-info/30 bg-info/10 text-foreground rounded-[12px]">
          <KeyRoundIcon
            aria-hidden="true"
            className="text-info"
          />
          <AlertTitle className="text-foreground">
            Admin-assisted password resets
          </AlertTitle>
          <AlertDescription className="text-muted-foreground">
            Automated reset emails are not enabled on this Lumiwalls instance.
          </AlertDescription>
        </Alert>

        <ol className="text-muted-foreground grid list-decimal gap-2.5 pl-5 text-[14px] leading-[1.6] lg:text-[15px]">
          <li>
            Contact your Lumiwalls administrator and share the email address
            linked to your account.
          </li>
          <li>
            Your administrator can issue a temporary password from the user
            management console.
          </li>
          <li>
            Once signed in, you will be redirected to Profile security to set a
            new password right away.
          </li>
        </ol>

        <div className="flex flex-col gap-3 pt-1">
          <Link
            href="/"
            data-slot="button"
            className={cn(
              buttonVariants({ variant: "default" }),
              AUTH_PRIMARY_BUTTON_CLASS,
            )}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to sign in
          </Link>
          <Link
            href="/sign-up"
            data-slot="button"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "bg-secondary text-secondary-foreground hover:bg-accent h-[44px] w-full rounded-[12px] text-[15px] font-normal lg:h-[48px] lg:text-[16px]",
            )}>
            <UserPlusIcon data-icon="inline-start" />
            Create a new account
          </Link>
        </div>
      </div>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
