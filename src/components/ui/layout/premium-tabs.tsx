"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/layout/tabs";
import { cn } from "@/utils/id";
import { ReactNode } from "react";

export interface TabItem {
    value: string;
    label: string;
    icon?: React.ComponentType<{ className?: string }>;
    content: ReactNode;
}

interface PremiumTabsProps {
    tabs: TabItem[];
    defaultValue?: string;
    /** Controlled active tab — pass with onValueChange to allow external tab switching */
    value?: string;
    onValueChange?: (value: string) => void;
    className?: string;
    listClassName?: string;
    contentClassName?: string;
    animationClass?: string;
}

export function PremiumTabs({
    tabs,
    defaultValue,
    value,
    onValueChange,
    className,
    listClassName,
    contentClassName,
    animationClass = "animate-fade-in-up"
}: PremiumTabsProps) {
    const defaultTab = defaultValue || tabs[0]?.value;

    const tabsProps = value !== undefined
        ? { value, onValueChange }           // controlled
        : { defaultValue: defaultTab };       // uncontrolled

    return (
        <Tabs {...tabsProps} className={cn("w-full space-y-6", className)}>
            <TabsList className={cn(
                "flex w-full border-b bg-transparent p-0 h-auto rounded-none justify-start overflow-x-auto scrollbar-hide",
                listClassName
            )}>
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            className={cn(
                                "cursor-pointer rounded-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all",
                                "hover:text-primary",
                                "data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
                                "flex items-center gap-2 whitespace-nowrap"
                            )}
                        >
                            {Icon && <Icon className="h-4 w-4" />}
                            <span>{tab.label}</span>
                        </TabsTrigger>
                    );
                })}
            </TabsList>

            {tabs.map((tab) => (
                <TabsContent
                    key={tab.value}
                    value={tab.value}
                    className={cn(animationClass, contentClassName)}
                >
                    {tab.content}
                </TabsContent>
            ))}
        </Tabs>
    );
}
