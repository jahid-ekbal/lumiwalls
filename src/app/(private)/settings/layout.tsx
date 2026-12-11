import { SettingsNav } from "@/components/Settings/SettingsNav";
import PageHeader from "@/components/UI/PageHeader";
import { createMetadata } from "@/lib/metadata";
import type { LayoutProps } from "@/lib/type";

export const metadata = createMetadata({
  title: "Settings",
  description:
    "Manage your preferences and explore the Lumiwalls feature guide",
});

export default function SettingsLayout({ children }: LayoutProps) {
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Manage your public profile details, creator handle, gallery appearance, and role feature guide."
      />
      <SettingsNav />
      {children}
    </div>
  );
}
