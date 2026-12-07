"use client";

import { Toaster } from "sonner";
import { ThemeProvider, useTheme } from "./theme-provider";

function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      duration={3600}
      gap={10}
      toastOptions={{
        classNames: { toast: "toast-surface" },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      {children}
      <AppToaster />
    </ThemeProvider>
  );
}
