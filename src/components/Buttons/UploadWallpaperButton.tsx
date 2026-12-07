import Link from "next/link";
import type { Route } from "next";
import { UploadIcon } from "lucide-react";
import type { VariantProps } from "class-variance-authority";

import { buttonVariants } from "@/components/shadcnui/button";

export interface UploadWallpaperButtonProps {
  /** Navigation target (defaults to the upload creation route). */
  href?: string;
  /** Optional click handler; navigation still occurs unless `preventDefault` is called. */
  onClick?: () => void;
  /** Button label. */
  label?: string;
  /** Button variant. */
  variant?: VariantProps<typeof buttonVariants>["variant"];
  /** Button size. */
  size?: VariantProps<typeof buttonVariants>["size"];
}

export default function UploadWallpaperButton({
  href = "/upload/new",
  onClick,
  label = "Upload a wallpaper",
  variant = "secondary",
  size = "sm",
}: UploadWallpaperButtonProps) {
  return (
    <Link
      href={href as Route}
      className={buttonVariants({ variant, size })}
      onClick={onClick}>
      <UploadIcon data-icon="inline-start" />
      {label}
    </Link>
  );
}
