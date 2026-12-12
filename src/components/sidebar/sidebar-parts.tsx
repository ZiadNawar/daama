import React from "react";
import { LucideIcon, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/utils/id";
import { Button } from "@/components/ui/primitives/button";

interface SidebarIconProps {
    icon: LucideIcon;
    className?: string;
}

export const SidebarIcon: React.FC<SidebarIconProps> = ({ icon: Icon, className }) => (
    <Icon className={cn("h-5 w-5", className)} />
);

interface SidebarTextProps {
    children: React.ReactNode;
    className?: string;
    collapsed?: boolean;
}

export const SidebarText: React.FC<SidebarTextProps> = ({ children, className, collapsed }) => {
    if (collapsed) return null;
    return <span className={cn("truncate text-left w-full min-w-0", className)}>{children}</span>;
}

interface SidebarExpandIconProps {
    expanded: boolean;
    className?: string;
    collapsed?: boolean;
}

export const SidebarExpandIcon: React.FC<SidebarExpandIconProps> = ({ expanded, className, collapsed }) => {
    if (collapsed) return null;
    return expanded ? (
        <ChevronUp className={cn("h-4 w-4", className)} />
    ) : (
        <ChevronDown className={cn("h-4 w-4", className)} />
    );
};

interface SidebarButtonProps {
    icon: LucideIcon;
    label: string;
    active?: boolean;
    collapsed?: boolean;
    onClick?: () => void;
    rightSlot?: React.ReactNode;
    className?: string;
    id?: string;
    demoLabel?: boolean;
}

export const SidebarButton: React.FC<SidebarButtonProps> = ({
    icon,
    label,
    active,
    collapsed,
    onClick,
    rightSlot,
    className,
    id,
    demoLabel,
}) => {
    return (
        <Button
            variant={active ? "default" : "ghost"}
            onClick={onClick}
            className={cn(
                "w-full",
                collapsed
                    ? "flex justify-center"
                    : "grid grid-cols-[1.25rem_1fr_auto] gap-2 items-center",
                className
            )}
            id={id}
        >
            <SidebarIcon icon={icon} />
            <SidebarText collapsed={collapsed}>{label}</SidebarText>
            {!collapsed && demoLabel && (
                <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9px] font-semibold px-1.5 py-0.5 leading-none tracking-wider uppercase">
                    Demo
                </span>
            )}
            {!collapsed && rightSlot}
        </Button>
    );
};
