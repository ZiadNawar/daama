import { useRef, useState } from "react";
import { UserPlus, Menu, X, Sun, Moon, Monitor } from "lucide-react";
import { Button } from "@/components/ui/primitives/button";
import { Input } from "@/components/ui/inputs/input";
import { Avatar, AvatarFallback } from "@/components/ui/feedback/avatar";
import { Patient } from "@/types/patient";

interface AppNavbarProps {
  /** Current search term */
  searchTerm: string;
  onSearchChange: (term: string) => void;
  /** Patients that match the search term for the spotlight dropdown */
  searchResults: Patient[];
  onSelectSearchResult: (patient: Patient) => void;
  /** Fires when the "Add Patient" icon button is clicked */
  onAddPatient: () => void;
  /** Mobile sidebar toggle */
  onToggleMobileSidebar: () => void;
  /** Current theme preference */
  theme: "light" | "dark" | "system";
  onToggleTheme: () => void;
}

/**
 * Top navbar, copied from the patient management system.
 * Voice, feedback, and AI chat actions are cloud-only and omitted.
 */
export function AppNavbar({
  searchTerm,
  onSearchChange,
  searchResults,
  onSelectSearchResult,
  onAddPatient,
  onToggleMobileSidebar,
  theme,
  onToggleTheme,
}: AppNavbarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <header
      className={`sticky top-0 bg-background/80 backdrop-blur-md px-3 py-2 md:px-5 md:py-3 border-b border-muted/40 shadow-sm animate-fade-in transition-all ${
        isSearchFocused ? "z-60" : "z-45"
      }`}
    >
      <div className="flex items-center gap-3">
        {/* Mobile sidebar toggle */}
        <Button
          id="navbar-mobile-sidebar-toggle"
          onClick={onToggleMobileSidebar}
          variant="ghost"
          size="icon-sm"
          className="md:hidden shrink-0"
          aria-label="Toggle navigation sidebar"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0 select-none px-1">
          <img src="assets/brand/wordmark-light.svg" className="h-7 w-auto drop-shadow-sm dark:hidden" alt="Daama Logo" />
          <img src="assets/brand/wordmark-dark.svg" className="h-7 w-auto drop-shadow-sm hidden dark:block" alt="Daama Logo" />
        </div>

        {/* Search (centered, takes remaining space) */}
        <div className="relative flex-1 max-w-2xl mx-auto">
          <Input
            ref={inputRef}
            id="navbar-global-search"
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.currentTarget.blur();
              }
            }}
            placeholder="Search patients…"
            size="responsive-md"
            className={`w-full transition-all duration-300 pr-8 ${
              isSearchFocused
                ? "bg-background border-ring shadow-md ring-[3px] ring-ring/50"
                : "bg-background/50"
            }`}
          />

          {/* Clear button */}
          {searchTerm && (
            <Button
              onClick={() => onSearchChange("")}
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 rounded-full"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </Button>
          )}

          {/* Spotlight dropdown */}
          {searchResults.length > 0 && isSearchFocused && (
            <div
              className="absolute left-0 top-full bg-background border border-muted rounded-xl shadow-2xl mt-2 w-full max-h-[50vh] overflow-y-auto z-100 animate-fade-in"
              role="listbox"
              aria-label="Search results"
            >
              {searchResults.map((patient) => (
                <div
                  key={patient.id}
                  role="option"
                  aria-selected="false"
                  className="p-3 hover:bg-muted cursor-pointer flex items-center gap-3 transition-colors border-b border-muted/10 last:border-0"
                  onMouseDown={() => onSelectSearchResult(patient)}
                >
                  <Avatar size="sm">
                    <AvatarFallback>{patient.info.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium truncate">{patient.info.name}</span>
                    {patient.contactDetails?.phone && (
                      <span className="text-xs text-muted-foreground truncate">
                        {patient.contactDetails.phone}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Theme toggle */}
          <Button
            id="navbar-theme-toggle"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleTheme}
            aria-label={`Theme: ${theme}. Switch theme`}
            title={`Theme: ${theme}`}
            className="text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {theme === "dark" ? <Moon className="h-4 w-4" /> : theme === "light" ? <Sun className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          </Button>

          {/* Add Patient */}
          <Button
            id="navbar-add-patient"
            variant="ghost"
            size="icon-sm"
            onClick={onAddPatient}
            aria-label="Add new patient"
            title="Add Patient"
            className="text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <UserPlus className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
