import { ProfileNav } from "@/components/Profile/ProfileNav";
import { buttonVariants } from "@/components/shadcnui/button";
import PageHeader from "@/components/UI/PageHeader";
import { createMetadata } from "@/lib/metadata";
import type { LayoutProps } from "@/lib/type";
import { HelpCircleIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

export const metadata = createMetadata({
  title: "Profile",
  description: "Your member identity and account security on Lumiwalls",
});

export default function ProfileLayout({ children }: LayoutProps) {
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Creator"
        title="Profile"
        description="Your member identity, decorations studio, and account security on Lumiwalls."
        actions={
          <Link
            href={"/settings/help" as Route}
            className={buttonVariants({ variant: "outline", size: "sm" })}>
            <HelpCircleIcon data-icon="inline-start" />
            Help guide
          </Link>
        }
      />
      <ProfileNav />
      {children}
    </div>
  );
}
