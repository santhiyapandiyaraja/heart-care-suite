import { Moon, Sun, Palette, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme, ACCENTS, type AccentKey } from "@/lib/theme-context";

export function ThemeToggle() {
  const { mode, toggleMode, accent, setAccent } = useTheme();

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Toggle dark mode"
        onClick={toggleMode}
        className="h-9 w-9"
      >
        {mode === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Change accent color" className="h-9 w-9">
            <Palette className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>Accent color</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(Object.keys(ACCENTS) as AccentKey[]).map((key) => (
            <DropdownMenuItem key={key} onClick={() => setAccent(key)} className="gap-2">
              <span className="h-4 w-4 rounded-full border border-border" style={{ background: ACCENTS[key].hero }} />
              <span className="flex-1 text-sm">{ACCENTS[key].label}</span>
              {accent === key && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
