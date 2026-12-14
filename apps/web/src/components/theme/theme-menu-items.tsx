import { m } from "@/i18n/messages";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/lib/theme";
import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const THEME_OPTIONS = [
  { value: "system", label: () => m["common.nav.theme_system"]() },
  { value: "light", label: () => m["common.nav.theme_light"]() },
  { value: "dark", label: () => m["common.nav.theme_dark"]() },
] as const;

export function ThemeMenuItems() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  return (
    <DropdownMenuRadioGroup
      onValueChange={(value) => setTheme(String(value))}
      value={mounted ? theme : undefined}
    >
      {THEME_OPTIONS.map((option) => (
        <DropdownMenuRadioItem key={option.value} value={option.value}>
          {option.label()}
        </DropdownMenuRadioItem>
      ))}
    </DropdownMenuRadioGroup>
  );
}
