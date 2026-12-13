import { Users, Calendar, ChevronRight, ChevronLeft } from "lucide-react";
import { SidebarNavButton } from "./SidebarNavButton";
import { Avatar, AvatarFallback } from "@/components/ui/feedback/avatar";
import { Button } from "@/components/ui/primitives/button";

/**
 * Sidebar, copied from the patient management system.
 * Daama is a single-practice local install: one nav item, no practice
 * switcher or user menu — the staff login is configured on the host.
 */
export function Sidebar({
  collapsed,
  setCollapsed,
  activeView,
  onView,
}: {
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  activeView: "patients" | "calendar";
  onView: (view: "patients" | "calendar") => void;
}) {
  return (
    <aside
      className={`h-full flex flex-col border-r bg-card/80 glass smooth-transition transition-all duration-300 overflow-hidden`}
    >
      <div className="flex flex-col flex-1 overflow-hidden">
        <nav
          className={`flex-1 ${collapsed ? "p-1.5" : "p-2 md:p-4"
            } space-y-1 md:space-y-2 overflow-y-auto`}
        >
          <SidebarNavButton
            label={collapsed ? "" : "Patients"}
            icon={Users}
            active={activeView === "patients"}
            onClick={() => onView("patients")}
            collapsed={collapsed}
          />
          <SidebarNavButton
            label={collapsed ? "" : "Calendar"}
            icon={Calendar}
            active={activeView === "calendar"}
            onClick={() => onView("calendar")}
            collapsed={collapsed}
          />
        </nav>
      </div>
      <div
        className={`flex flex-col border-t bg-card gap-1 overflow-hidden ${
          collapsed ? "p-1.5" : "px-3 py-3 sm:px-5"
        }`}
      >
        {/* Local installation note (expanded only) */}
        {!collapsed && (
          <div className="pb-1">
            <p className="text-xs text-muted-foreground">Local installation</p>
          </div>
        )}

        {/* Staff + Collapse Button */}
        <div
          className={`flex items-center ${
            collapsed ? "flex-col gap-1" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Avatar size="sm">
              <AvatarFallback>A</AvatarFallback>
            </Avatar>
            {!collapsed && (
              <span className="text-sm font-medium truncate">Staff</span>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full shrink-0"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
}
