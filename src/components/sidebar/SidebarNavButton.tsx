import { LucideIcon } from "lucide-react";
import { SidebarButton } from "./sidebar-parts";
import React from "react";

interface SidebarNavButtonProps {
  label?: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  collapsed?: boolean;
  badge?: number;
  demoLabel?: boolean;
}

export const SidebarNavButton: React.FC<SidebarNavButtonProps> = ({
  label = "",
  icon,
  active,
  onClick,
  collapsed,
  badge,
  demoLabel,
}) => (
  <SidebarButton
    label={label}
    icon={icon}
    active={active}
    onClick={onClick}
    demoLabel={demoLabel}
    collapsed={collapsed}
    rightSlot={
      badge && badge > 0 ? (
        <span className="inline-flex items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold min-w-[1.1rem] h-[1.1rem] px-1 leading-none">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : undefined
    }
  />
);
