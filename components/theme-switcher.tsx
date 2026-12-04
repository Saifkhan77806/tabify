"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/** Light / Dark / System theme switch. */
export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser; render a neutral state until mounted
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={mounted ? theme : undefined}
      onValueChange={(value) => value && setTheme(value)}
      aria-label="Color theme"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={`${label} theme`}
          title={`${label} theme`}
          className="gap-1.5 px-2.5"
        >
          <Icon className="size-4" />
          <span className="hidden sm:inline">{label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
