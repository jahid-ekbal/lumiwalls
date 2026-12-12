"use client";

import PasswordInput from "@/components/Auth/PasswordInput";
import { ProfileNav } from "@/components/Profile/ProfileNav";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/shadcnui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcnui/alert-dialog";
import { Badge } from "@/components/shadcnui/badge";
import { Button } from "@/components/shadcnui/button";
import { Checkbox } from "@/components/shadcnui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/shadcnui/field";
import { authClient, signOutCurrentDevice } from "@/lib/auth-client";
import { profilePasswordSchema } from "@/lib/zodSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  KeyRoundIcon,
  Loader2Icon,
  ShieldAlertIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";

type ListSessionsResult = Awaited<ReturnType<typeof authClient.listSessions>>;
type AuthSession = NonNullable<ListSessionsResult["data"]>[number] & {
  browserName?: string | null;
  browserVersion?: string | null;
  osName?: string | null;
  osVersion?: string | null;
  deviceArch?: string | null;
  deviceType?: string | null;
  isVpnOrProxy?: boolean | null;
};

type ConfirmKind = "allOthers" | "allDevices" | "selected" | null;

const SESSION_METADATA_URL = "/api/profile/session-metadata";

const HIGH_ENTROPY_KEYS = [
  "platform",
  "platformVersion",
  "fullVersionList",
  "architecture",
  "bitness",
  "model",
] as const;

function parseClientHints(uaData: {
  brands?: Array<{ brand: string; version: string }>;
  platform?: string;
  platformVersion?: string;
  architecture?: string;
  mobile?: boolean;
  model?: string;
}): {
  browserName: string | null;
  browserVersion: string | null;
  osName: string | null;
  osVersion: string | null;
  deviceArch: string | null;
  deviceType: string | null;
} {
  let browserName: string | null = null;
  let browserVersion: string | null = null;
  if (uaData.brands?.length) {
    const top = uaData.brands[0];
    browserName = top.brand ?? null;
    browserVersion = top.version ?? null;
  }

  const platform = uaData.platform ?? null;
  let osName: string | null = platform;
  const osVersion: string | null = uaData.platformVersion ?? null;

  if (platform === "Windows") {
    const major = osVersion ? Number.parseInt(osVersion.split(".")[0], 10) : NaN;
    if (!Number.isNaN(major) && major >= 13) {
      osName = "Windows 11";
    } else if (!Number.isNaN(major) && major >= 1 && major <= 10) {
      osName = "Windows 10";
    } else {
      osName = "Windows";
    }
  } else if (platform === "macOS") {
    osName = "macOS";
  } else if (platform === "Android") {
    osName = "Android";
  } else if (platform === "iOS") {
    osName = "iOS";
  } else if (platform === "Linux") {
    osName = "Linux";
  }

  const deviceArch = uaData.architecture ?? null;
  const deviceType = uaData.mobile ? "Mobile" : "Desktop";

  return { browserName, browserVersion, osName, osVersion, deviceArch, deviceType };
}

async function syncSessionMetadata(): Promise<void> {
  if (typeof navigator === "undefined") {
    return;
  }

  let payload: {
    browserName?: string;
    browserVersion?: string;
    osName?: string;
    osVersion?: string;
    deviceArch?: string;
    deviceType?: string;
  } = {};

  const uaData = (navigator as unknown as {
    userAgentData?: {
      getHighEntropyValues: (keys: readonly string[]) => Promise<Record<string, unknown>>;
    };
  }).userAgentData;

  if (uaData?.getHighEntropyValues) {
    try {
      const values = await uaData.getHighEntropyValues(HIGH_ENTROPY_KEYS);
      const parsed = parseClientHints(values as Record<string, string | number | boolean | Array<{ brand: string; version: string }>>);
      payload = {
        browserName: parsed.browserName ?? undefined,
        browserVersion: parsed.browserVersion ?? undefined,
        osName: parsed.osName ?? undefined,
        osVersion: parsed.osVersion ?? undefined,
        deviceArch: parsed.deviceArch ?? undefined,
        deviceType: parsed.deviceType ?? undefined,
      };
    } catch {
      // Fall through to UA-string fallback below.
    }
  }

  if (!payload.browserName && typeof navigator.userAgent === "string") {
    const ua = navigator.userAgent;
    const browser =
      ua.includes("Edg/") ? "Edge"
      : ua.includes("Firefox/") ? "Firefox"
      : ua.includes("Chrome/") ? "Chrome"
      : ua.includes("Safari/") ? "Safari"
      : null;
    const os =
      ua.includes("Windows") ? "Windows"
      : ua.includes("Mac OS") ? "macOS"
      : ua.includes("Android") ? "Android"
      : ua.includes("iPhone") || ua.includes("iPad") ? "iOS"
      : ua.includes("Linux") ? "Linux"
      : null;
    if (browser) payload.browserName = browser;
    if (os) payload.osName = os;
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  try {
    await fetch(SESSION_METADATA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    // Silently ignore failures; session metadata is best-effort.
  }
}

const mapAuthError = (message: string | null | undefined): string => {
  if (!message) {
    return "Something went wrong. Try again.";
  }
  const normalized = message.toLowerCase();
  if (
    normalized.includes("invalid password") ||
    normalized.includes("incorrect password") ||
    normalized.includes("wrong password")
  ) {
    return "That is not your current password. Try again.";
  }
  return message;
};

type ProfileSecurityProps = {
  forceReset?: boolean;
};

const ProfileSecurity = ({ forceReset = false }: ProfileSecurityProps) => {
  const router = useRouter();
  const {
    handleSubmit,
    control,
    formState: { isSubmitting, isValid },
    reset,
  } = useForm({
    resolver: zodResolver(profilePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "all",
  });

  const [sessions, setSessions] = useState<AuthSession[] | null>(null);
  const [currentToken, setCurrentToken] = useState<string | null>(null);
  const [revokingToken, setRevokingToken] = useState<string | null>(null);
  const [isRevokingOthers, setIsRevokingOthers] = useState(false);
  const [isRevokingAllDevices, setIsRevokingAllDevices] = useState(false);
  const [isRevokingSelected, setIsRevokingSelected] = useState(false);
  const [selectedTokens, setSelectedTokens] = useState<Set<string>>(new Set());
  const [confirmKind, setConfirmKind] = useState<ConfirmKind>(null);
  const [metadataSynced, setMetadataSynced] = useState(false);

  const loadSessions = useCallback(async () => {
    const [listed, current] = await Promise.all([
      authClient.listSessions(),
      authClient.getSession(),
    ]);
    const nextSessions = listed.data ?? [];
    setSessions(nextSessions);
    setCurrentToken(current.data?.session?.token ?? null);
    // Drop selections for sessions that no longer exist.
    setSelectedTokens((prev) => {
      const next = new Set(prev);
      for (const token of next) {
        if (!nextSessions.some((session) => session.token === token)) {
          next.delete(token);
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!metadataSynced) {
      void syncSessionMetadata().then(() => setMetadataSynced(true));
    }

    const timer = setTimeout(() => {
      void loadSessions();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSessions, metadataSynced]);

  const changePasswordHandler = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    const { error } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: true,
    });
    if (error) {
      toast.error(mapAuthError(error.message));
      return;
    }
    await authClient.getSession({ query: { disableCookieCache: true } });
    toast.success("Password updated and other sessions signed out");
    reset();
    if (forceReset) {
      router.replace("/browse");
      router.refresh();
    } else {
      router.refresh();
    }
  };

  const toggleSelection = useCallback((token: string) => {
    setSelectedTokens((prev) => {
      const next = new Set(prev);
      if (next.has(token)) {
        next.delete(token);
      } else {
        next.add(token);
      }
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    const all = (sessions ?? []).map((session) => session.token);
    if (all.length > 0 && all.every((token) => selectedTokens.has(token))) {
      setSelectedTokens(new Set());
    } else {
      setSelectedTokens(new Set(all));
    }
  }, [sessions, selectedTokens]);

  const selectedCount = selectedTokens.size;
  const includesCurrentDevice =
    currentToken !== null && selectedTokens.has(currentToken);
  const isAllSelected =
    sessions !== null &&
    sessions.length > 0 &&
    sessions.every((session) => selectedTokens.has(session.token));

  const revokeOne = async (session: AuthSession) => {
    const isCurrent = currentToken !== null && session.token === currentToken;
    if (isCurrent) {
      await signOutCurrentDevice();
      return;
    }
    setRevokingToken(session.token);
    const { error } = await authClient.revokeSession({
      token: session.token,
    });
    if (error) {
      toast.error(mapAuthError(error.message));
    } else {
      toast.success("Signed out of that session");
      setSelectedTokens((prev) => {
        const next = new Set(prev);
        next.delete(session.token);
        return next;
      });
      await loadSessions();
      router.refresh();
    }
    setRevokingToken(null);
  };

  const handleConfirmAllOthers = async () => {
    setIsRevokingOthers(true);
    try {
      const { error } = await authClient.revokeOtherSessions();
      if (error) {
        toast.error(mapAuthError(error.message));
        return;
      }
      toast.success("Signed out everywhere else");
      setSelectedTokens(new Set());
      await loadSessions();
      router.refresh();
    } catch {
      toast.error("Failed to sign out of other devices. Try again.");
    } finally {
      setIsRevokingOthers(false);
      setConfirmKind(null);
    }
  };

  const handleConfirmAllDevices = async () => {
    setIsRevokingAllDevices(true);
    try {
      const { error } = await authClient.revokeSessions();
      if (error) {
        toast.error(mapAuthError(error.message));
        setIsRevokingAllDevices(false);
        setConfirmKind(null);
        return;
      }
      await signOutCurrentDevice(); // hard-redirects to the sign-in page
    } catch {
      toast.error("Failed to sign out of all devices. Try again.");
    } finally {
      setIsRevokingAllDevices(false);
      setConfirmKind(null);
    }
  };

  const revokeSelected = async () => {
    const selected = Array.from(selectedTokens);
    if (selected.length === 0) {
      return;
    }
    setIsRevokingSelected(true);
    try {
      const otherTokens = selected.filter((token) => token !== currentToken);
      await Promise.all(
        otherTokens.map((token) => authClient.revokeSession({ token })),
      );
      if (includesCurrentDevice) {
        await signOutCurrentDevice(); // hard-redirects to the sign-in page
        return;
      }
      setSelectedTokens(new Set());
      await loadSessions();
      router.refresh();
      toast.success(
        `Signed out of ${selected.length} device${
          selected.length === 1 ? "" : "s"
        }`,
      );
    } catch {
      toast.error("Failed to sign out the selected devices. Try again.");
    } finally {
      setIsRevokingSelected(false);
    }
  };

  const deviceLabel = (entry: AuthSession): string => {
    const parts: string[] = [];
    if (entry.browserName && entry.browserVersion) {
      parts.push(`${entry.browserName} ${entry.browserVersion}`);
    } else if (entry.browserName) {
      parts.push(entry.browserName);
    }
    if (entry.osName && entry.osVersion) {
      parts.push(`on ${entry.osName} ${entry.osVersion}`);
    } else if (entry.osName) {
      parts.push(`on ${entry.osName}`);
    }
    if (parts.length === 0) {
      return "Unknown device";
    }
    return parts.join(" ");
  };

  return (
    <div className="grid gap-6">
      {!forceReset ?
        <ProfileNav activeTab="security" />
      : null}
      {forceReset ? (
        <Alert variant="destructive">
          <ShieldAlertIcon aria-hidden="true" />
          <AlertTitle>Temporary password rotation required</AlertTitle>
          <AlertDescription>
            An administrator issued a temporary password for your account. Enter
            your temporary password below and set a new private password to
            unlock the gallery.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>
              Confirm your current password and choose a new one. All other
              signed-in devices will be signed out automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit(changePasswordHandler)}
              className="grid gap-4"
              noValidate>
              <FieldGroup>
                <Controller
                  name="currentPassword"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>
                        Current password
                      </FieldLabel>
                      <PasswordInput
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        autoComplete="current-password"
                        placeholder="Enter your current password"
                      />
                      {fieldState.invalid ? (
                        <FieldError errors={[fieldState.error]} />
                      ) : null}
                    </Field>
                  )}
                />

                <Controller
                  name="newPassword"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>New password</FieldLabel>
                      <PasswordInput
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                      />
                      {fieldState.invalid ? (
                        <FieldError errors={[fieldState.error]} />
                      ) : null}
                    </Field>
                  )}
                />

                <Controller
                  name="confirmPassword"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={field.name}>Confirm password</FieldLabel>
                      <PasswordInput
                        {...field}
                        id={field.name}
                        aria-invalid={fieldState.invalid}
                        autoComplete="new-password"
                        placeholder="Repeat the new password"
                      />
                      {fieldState.invalid ? (
                        <FieldError errors={[fieldState.error]} />
                      ) : null}
                    </Field>
                  )}
                />
              </FieldGroup>

              <div>
                <Button
                  type="submit"
                  disabled={isSubmitting || !isValid}>
                  {isSubmitting ? (
                    <>
                      <Loader2Icon
                        data-icon="inline-start"
                        className="animate-spin"
                      />
                      <span>Updating</span>
                    </>
                  ) : (
                    <>
                      <KeyRoundIcon data-icon="inline-start" />
                      <span>Update password</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
            <CardDescription>
              Devices and browsers signed in to your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
              {selectedCount > 0 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isRevokingSelected}
                    onClick={toggleSelectAll}>
                    {isAllSelected ? "Deselect all" : "Select all"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isRevokingSelected}
                    onClick={revokeSelected}>
                    {isRevokingSelected ? (
                      <>
                        <Loader2Icon className="animate-spin" />
                        <span>Signing out</span>
                      </>
                    ) : (
                      <>
                        Sign out selected ({selectedCount})
                      </>
                    )}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={
                      isRevokingOthers ||
                      isRevokingAllDevices ||
                      (sessions ?? []).length <= 1
                    }
                    onClick={() => setConfirmKind("allOthers")}>
                    {isRevokingOthers ? (
                      <>
                        <Loader2Icon className="animate-spin" />
                        <span>Signing out</span>
                      </>
                    ) : (
                      <>
                        <UsersIcon data-icon="inline-start" className="size-4" />
                        <span>Sign out all others</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={
                      isRevokingAllDevices ||
                      isRevokingOthers ||
                      !sessions ||
                      sessions.length === 0
                    }
                    onClick={() => setConfirmKind("allDevices")}>
                    {isRevokingAllDevices ? (
                      <>
                        <Loader2Icon className="animate-spin" />
                        <span>Signing out</span>
                      </>
                    ) : (
                      <>
                        <UsersIcon data-icon="inline-start" className="size-4" />
                        <span>Sign out all devices</span>
                      </>
                    )}
                  </Button>
                </>
              )}
            </div>

            {sessions === null ? (
              <p className="text-muted-foreground text-sm">
                Loading sessions.
              </p>
            ) : sessions.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No active sessions.
              </p>
            ) : (
              <ul className="grid gap-2">
                {sessions.map((entry) => {
                  const isCurrent =
                    currentToken !== null && entry.token === currentToken;
                  const isBusy = revokingToken === entry.token;
                  const isSelected = selectedTokens.has(entry.token);
                  return (
                    <li
                      key={entry.token}
                      className="border-border/60 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelection(entry.token)}
                          aria-label={`Select ${deviceLabel(entry)}`}
                        />
                        <div className="grid min-w-0 gap-0.5">
                          <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                            {deviceLabel(entry)}
                            {isCurrent ? (
                              <Badge variant="secondary">This device</Badge>
                            ) : null}
                          </span>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs tabular-nums">
                            <span>
                              {entry.ipAddress ? (
                                <span className="text-foreground">{entry.ipAddress}</span>
                              ) : (
                                "Unknown IP"
                              )}
                            </span>
                            {entry.osName || entry.deviceArch ? (
                              <span>
                                {entry.osName}
                                {entry.deviceArch ? ` (${entry.deviceArch})` : null}
                              </span>
                            ) : null}
                            {entry.browserName || entry.browserVersion ? (
                              <span>
                                {entry.browserName}
                                {entry.browserVersion ? ` ${entry.browserVersion}` : null}
                              </span>
                            ) : null}
                            {entry.isVpnOrProxy ? (
                              <Badge variant="destructive">
                                VPN / Proxy
                              </Badge>
                            ) : null}
                          </div>
                          <span className="text-muted-foreground text-xs">
                            Signed in{" "}
                            {format(new Date(entry.createdAt), "MMM d, yyyy, h:mm a")}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="destructive"
                        size="xs"
                        disabled={isBusy}
                        onClick={() => void revokeOne(entry)}
                        aria-label={
                          isCurrent
                            ? "Sign out of this device"
                            : "Sign out of this session"
                        }>
                        {isBusy ? (
                          <Loader2Icon className="size-3 animate-spin" />
                        ) : (
                          <XIcon data-icon="inline-start" className="size-3" />
                        )}
                        <span>Sign out</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={confirmKind === "allOthers" || confirmKind === "allDevices"}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmKind(null);
          }
        }}>
        <AlertDialogContent>
          {confirmKind === "allOthers" ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Sign out of all other devices?</AlertDialogTitle>
                <AlertDialogDescription>
                  Every session except the one you are using now will be
                  revoked. You will stay signed in on this device.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isRevokingOthers}
                  onClick={handleConfirmAllOthers}>
                  {isRevokingOthers ? (
                    <>
                      <Loader2Icon className="animate-spin" />
                      <span>Signing out</span>
                    </>
                  ) : (
                    <>
                      Sign out all others
                    </>
                  )}
                </Button>
              </AlertDialogFooter>
            </>
          ) : (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Sign out of all devices?</AlertDialogTitle>
                <AlertDialogDescription>
                  All sessions for your account will be revoked and you will
                  be signed out everywhere, including this device.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isRevokingAllDevices}
                  onClick={handleConfirmAllDevices}>
                  {isRevokingAllDevices ? (
                    <>
                      <Loader2Icon className="animate-spin" />
                      <span>Signing out</span>
                    </>
                  ) : (
                    <>
                      Sign out all devices
                    </>
                  )}
                </Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ProfileSecurity;
