import PageHeader from "@/components/UI/PageHeader";
import { ProfileNav } from "@/components/Profile/ProfileNav";
import { createMetadata } from "@/lib/metadata";
import type { LayoutProps } from "@/lib/type";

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
        description="Your member identity and account security on Lumiwalls."
      />
      <ProfileNav />
      {children}
    </div>
  );
}