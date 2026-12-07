"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  Check,
  Download,
  KeyRound,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Palette,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useTheme, type Theme } from "@/components/theme-provider";
import { useApp } from "./app-provider";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FieldError, FieldLabel, Input } from "@/components/ui/input";
import { AVATAR_COLORS } from "@/lib/constants";
import { ApiRequestError, apiFetch } from "@/lib/client";
import type { BootstrapData, User } from "@/lib/types";
import { cn } from "@/lib/utils";

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold tracking-[-0.02em]">{title}</h2>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function SettingsView() {
  const snapshot = useApp();
  const { updateProfile, changePassword, refresh } = snapshot;
  const user = snapshot.user as User | undefined;
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [name, setName] = useState(user?.name ?? "");
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor ?? AVATAR_COLORS[0]);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setAvatarColor(user.avatarColor);
  }, [user]);

  if (!snapshot.data || !snapshot.user) return null;
    const data: BootstrapData = snapshot.data;
  const currentUser: User = snapshot.user;

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileErrors({});
    try {
      await updateProfile({ name, avatarColor });
      toast.success("Profile saved");
    } catch (error) {
      if (error instanceof ApiRequestError) setProfileErrors(error.fields ?? {});
      toast.error(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function savePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordErrors({});
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated", {
        description: "Other devices stay signed in until you log them out.",
      });
    } catch (error) {
      if (error instanceof ApiRequestError) setPasswordErrors(error.fields ?? {});
      toast.error(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setPasswordSaving(false);
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        user: { name: currentUser.name, email: currentUser.email },
        projects: data.projects,
        labels: data.labels,
        tasks: data.tasks,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tickdone-export-${format(new Date(), "yyyy-MM-dd")}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    } catch {
      toast.error("Could not export your data.");
    } finally {
      setExporting(false);
    }
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
      await refresh();
      router.replace("/login");
    } catch {
      toast.error("Could not sign you out.");
      setLoggingOut(false);
    }
  }

  const themes = [
    { value: "light" as Theme, label: "Light", icon: Sun },
    { value: "dark" as Theme, label: "Dark", icon: Moon },
    { value: "system" as Theme, label: "System", icon: Monitor },
  ];

  return (
    <div className="max-w-2xl">
      <header className="mb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Settings</p>
        <h1 className="mt-1.5 text-[30px] font-bold leading-[1.05] tracking-[-0.045em] sm:text-[38px]">
          Make it
          <span className="ml-2 font-serif text-[0.92em] font-normal italic tracking-[-0.02em] text-muted">
            yours
          </span>
        </h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
          Small adjustments, a calmer workspace.
        </p>
      </header>

      <div className="space-y-3">
        <Section
          icon={<UserRound className="h-4 w-4" />}
          title="Profile"
          description="How you show up across the workspace."
        >
          <form onSubmit={saveProfile} className="space-y-3.5">
            <div className="flex items-center gap-3.5">
              <Avatar name={name || currentUser.name} color={avatarColor} size={46} />
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    aria-label={`Use ${color}`}
                    aria-pressed={avatarColor === color}
                    className={cn(
                      "h-6 w-6 rounded-full transition-transform hover:scale-110",
                      avatarColor === color && "ring-2 ring-ink ring-offset-2 ring-offset-surface",
                    )}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="settings-name">Display name</FieldLabel>
              <Input
                id="settings-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                invalid={Boolean(profileErrors.name)}
                maxLength={60}
              />
              <FieldError>{profileErrors.name}</FieldError>
            </div>
            <div>
              <FieldLabel>Email</FieldLabel>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-surface-2/50 px-3.5 text-[13px] text-muted">
                <Mail className="h-3.5 w-3.5" />
                {currentUser.email}
                <span className="ml-auto text-[10px] uppercase tracking-[0.1em] text-muted/60">
                  Locked
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={profileSaving}>
                Save profile
              </Button>
            </div>
          </form>
        </Section>

        <Section
          icon={<Palette className="h-4 w-4" />}
          title="Appearance"
          description="TickDone adapts to the light around you."
        >
          <div className="grid grid-cols-3 gap-2">
            {themes.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTheme(item.value)}
                aria-pressed={theme === item.value}
                className={cn(
                  "flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border transition-colors",
                  theme === item.value
                    ? "border-accent/60 bg-accent-soft text-ink"
                    : "border-border bg-surface-2/40 text-muted hover:text-ink",
                )}
              >
                <item.icon className="h-4 w-4" />
                <span className="text-[11px] font-semibold">{item.label}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section
          icon={<KeyRound className="h-4 w-4" />}
          title="Password"
          description="Use at least 8 characters. Longer is better."
        >
          <form onSubmit={savePassword} className="space-y-3.5">
            <div>
              <FieldLabel htmlFor="current-password">Current password</FieldLabel>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                invalid={Boolean(passwordErrors.currentPassword)}
              />
              <FieldError>{passwordErrors.currentPassword}</FieldError>
            </div>
            <div>
              <FieldLabel htmlFor="new-password">New password</FieldLabel>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                invalid={Boolean(passwordErrors.newPassword)}
              />
              <FieldError>{passwordErrors.newPassword}</FieldError>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                loading={passwordSaving}
                disabled={!currentPassword || !newPassword}
              >
                Update password
              </Button>
            </div>
          </form>
        </Section>

        <Section
          icon={<Download className="h-4 w-4" />}
          title="Your data"
          description="Everything is yours. Take a copy whenever you like."
        >
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void exportData()}
              loading={exporting}
              icon={<Download className="h-3.5 w-3.5" />}
            >
              Export as JSON
            </Button>
            <span className="text-[11px] text-muted">
              {data.tasks.length} tasks · {data.projects.length} projects · {data.labels.length} labels
            </span>
          </div>
        </Section>

        <Section
          icon={<LogOut className="h-4 w-4" />}
          title="Session"
          description={`Signed in since ${format(new Date(currentUser.createdAt), "MMM d, yyyy")}.`}
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLogoutOpen(true)}
            icon={<LogOut className="h-3.5 w-3.5" />}
          >
            Sign out
          </Button>
        </Section>

        <p className="flex items-center gap-1.5 pt-1 text-[10.5px] text-muted/60">
          <Check className="h-3 w-3" />
          TickDone v2 · built with care
          <Trash2 className="ml-auto h-3 w-3" />
          Deleting a project never deletes your tasks.
        </p>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => void logout()}
        title="Sign out of TickDone?"
        description="You can sign back in any time with your email and password."
        confirmLabel="Sign out"
        loading={loggingOut}
        danger={false}
      />
    </div>
  );
}
