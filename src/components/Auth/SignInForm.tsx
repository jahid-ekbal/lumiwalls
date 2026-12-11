"use client";

import PasswordInput from "@/components/Auth/PasswordInput";
import {
  AUTH_FIELD_LABEL_CLASS,
  AUTH_INPUT_CLASS,
  AUTH_PRIMARY_BUTTON_CLASS,
  isSafeCallbackUrl,
} from "@/components/Auth/authShared";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/shadcnui/alert";
import { Button } from "@/components/shadcnui/button";
import { Checkbox } from "@/components/shadcnui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import { Label } from "@/components/shadcnui/label";
import { authClient } from "@/lib/auth-client";
import { signInSchema, type SignInType } from "@/lib/zodSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon, Loader2Icon, LockIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";

const SignInForm = () => {
  const { replace } = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const [formError, setFormError] = useState<string | null>(null);

  const {
    handleSubmit,
    control,
    formState: { isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
    mode: "onTouched",
  });

  const signInHandler = async ({ email, password, rememberMe }: SignInType) => {
    setFormError(null);
    const { error } = await authClient.signIn.email({
      email,
      password,
      rememberMe,
    });

    if (error) {
      const message =
        error.message ?? "Unable to sign in. Check your credentials.";
      setFormError(message);
      toast.error(message);
      return;
    }

    toast.success("Welcome back!");
    reset();
    if (isSafeCallbackUrl(callbackUrl)) {
      replace(callbackUrl);
      return;
    }
    const { data: session } = await authClient.getSession();
    if (session?.user.role === "admin") {
      replace("/admin");
    } else {
      replace("/browse");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(signInHandler)}
      className="flex w-full flex-col gap-4 lg:gap-6"
      noValidate>
      <div
        aria-live="polite"
        aria-atomic="true">
        {formError ?
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden="true" />
            <AlertTitle>Sign in failed</AlertTitle>
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        : null}
      </div>

      <FieldGroup className="gap-4 lg:gap-6">
        <Controller
          name="email"
          control={control}
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              className="gap-2">
              <FieldLabel
                htmlFor={field.name}
                className={AUTH_FIELD_LABEL_CLASS}>
                Email
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="email"
                aria-invalid={fieldState.invalid}
                placeholder="Example@email.com"
                autoComplete="email"
                className={AUTH_INPUT_CLASS}
              />
              {fieldState.invalid ?
                <FieldError errors={[fieldState.error]} />
              : null}
            </Field>
          )}
        />

        <Controller
          name="password"
          control={control}
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              className="gap-2">
              <FieldLabel
                htmlFor={field.name}
                className={AUTH_FIELD_LABEL_CLASS}>
                Password
              </FieldLabel>
              <PasswordInput
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="At least 8 characters"
                autoComplete="current-password"
                className={AUTH_INPUT_CLASS}
              />
              {fieldState.invalid ?
                <FieldError errors={[fieldState.error]} />
              : null}
            </Field>
          )}
        />
      </FieldGroup>

      <div className="flex items-center justify-between gap-3">
        <Controller
          name="rememberMe"
          control={control}
          render={({ field }) => (
            <Field
              orientation="horizontal"
              className="w-auto gap-2">
              <Checkbox
                id={field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
                className="border-border bg-card dark:bg-input/60"
              />
              <Label
                htmlFor={field.name}
                className="text-muted-foreground text-[13px] font-normal lg:text-[14px]">
                Remember me
              </Label>
            </Field>
          )}
        />

        <Link
          href={"/forgot-password" as Route}
          className="text-primary text-[14px] leading-none font-medium tracking-[0.14px] underline-offset-4 hover:underline lg:text-[16px] lg:tracking-[0.16px]">
          Forgot Password?
        </Link>
      </div>

      <Button
        className={AUTH_PRIMARY_BUTTON_CLASS}
        type="submit"
        disabled={isSubmitting}>
        {isSubmitting ?
          <>
            <Loader2Icon
              data-icon="inline-start"
              className="animate-spin"
            />
            Signing in...
          </>
        : <>
            <LockIcon data-icon="inline-start" />
            Sign in
          </>
        }
      </Button>
    </form>
  );
};

export default SignInForm;
