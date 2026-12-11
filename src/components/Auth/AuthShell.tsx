import AmbientBackground from "@/components/Ambient/AmbientBackground";
import Brand from "@/components/Brand/Brand";
import ThemeToggleButton from "@/components/Buttons/ThemeToggleButton";
import Image from "next/image";
import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
};

const AuthShell = ({
  title,
  description,
  children,
  footer,
}: AuthShellProps) => {
  const currentYear = new Date().getFullYear();

  return (
    <div className="auth-shell-radii bg-background text-foreground relative isolate min-h-dvh w-full overflow-x-hidden">
      <AmbientBackground />
      <main className="mx-auto grid min-h-dvh w-full max-w-[1728px] grid-cols-1 content-start gap-5 p-5 min-[375px]:p-6 min-[390px]:gap-[27px] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:content-stretch lg:gap-x-8 lg:gap-y-4 lg:p-8">
        <div className="flex w-full items-center justify-between gap-3 lg:col-start-1 lg:row-start-1">
          <Brand />
          <ThemeToggleButton
            variant="outline"
            showLabel={true}
            className="rounded-full"
          />
        </div>

        <div className="ring-border/70 relative h-[180px] w-full overflow-hidden rounded-[20px] shadow-sm ring-1 sm:h-[240px] md:h-[260px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-full lg:min-h-[calc(100dvh-4rem)] lg:rounded-[24px]">
          <Image
            src="/images/login-art.jpg"
            alt="Botanical floral still life artwork"
            fill={true}
            priority={true}
            sizes="(max-width: 1023px) calc(100vw - 48px), 50vw"
            className="object-cover"
          />
        </div>

        <section
          aria-label={title}
          className="flex flex-1 flex-col items-center justify-between lg:col-start-1 lg:row-start-2">
          <div
            aria-hidden="true"
            className="hidden lg:block lg:h-2"
          />

          <div className="flex w-full max-w-[388px] flex-col gap-5 lg:my-auto lg:gap-10">
            <header className="flex flex-col gap-3 lg:gap-6">
              <h1 className="text-foreground text-[24px] leading-none font-semibold tracking-[0.24px] lg:text-[36px] lg:tracking-[0.36px]">
                {title}
              </h1>
              <p className="text-muted-foreground text-[15px] leading-[1.6] tracking-[0.15px] lg:text-[20px] lg:tracking-[0.2px]">
                {description}
              </p>
            </header>

            {children}

            {footer ?
              <div className="text-muted-foreground pt-0.5 text-center text-[15px] leading-[1.6] tracking-[0.15px] lg:pt-2 lg:text-[18px] lg:tracking-[0.18px]">
                {footer}
              </div>
            : null}
          </div>

          <footer className="text-muted-foreground pt-4 pb-1 text-center text-[14px] leading-none tracking-[0.14px] lg:pt-6 lg:pb-0 lg:text-[16px] lg:tracking-[0.16px]">
            &copy; {currentYear} LUMIWALLS. ALL RIGHTS RESERVED
          </footer>
        </section>
      </main>
    </div>
  );
};

export default AuthShell;
