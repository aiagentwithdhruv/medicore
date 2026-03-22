import { UrgencyLevel } from "@/types";
import { URGENCY_COLORS, URGENCY_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Siren, AlertTriangle, Clock, Heart } from "lucide-react";

const URGENCY_ICONS = {
  [UrgencyLevel.Emergency]: Siren,
  [UrgencyLevel.Urgent]: AlertTriangle,
  [UrgencyLevel.Routine]: Clock,
  [UrgencyLevel.SelfCare]: Heart,
};

interface UrgencyBadgeProps {
  urgency: UrgencyLevel;
  reason?: string;
  size?: "sm" | "md";
  className?: string;
}

export function UrgencyBadge({ urgency, reason, size = "md", className }: UrgencyBadgeProps) {
  const colorClass = URGENCY_COLORS[urgency];
  const label = URGENCY_LABELS[urgency];
  const Icon = URGENCY_ICONS[urgency];

  if (size === "sm") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
          colorClass,
          className
        )}
      >
        <Icon className="h-3 w-3" />
        {label}
      </span>
    );
  }

  return (
    <div className={cn("rounded-lg p-4", colorClass, className)}>
      <div className="flex items-center gap-2 mb-1">
        <Icon className="h-5 w-5" />
        <p className="font-semibold">{label}</p>
      </div>
      {reason && <p className="text-sm opacity-90">{reason}</p>}
    </div>
  );
}
