import { AbnormalValue } from "@/types";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface AbnormalHighlightProps {
  value: AbnormalValue;
}

const SEVERITY_STYLES: Record<string, string> = {
  mild: "bg-warning-light text-warning-dark border-l-warning",
  moderate: "bg-orange-50 text-orange-800 border-l-orange-500",
  severe: "bg-error-light text-error-dark border-l-error",
  critical: "bg-emergency-light text-emergency border-l-emergency",
};

const SEVERITY_LABELS: Record<string, string> = {
  mild: "Mild",
  moderate: "Moderate",
  severe: "Severe",
  critical: "Critical",
};

function getValueTrend(value: string, refRange: string): "high" | "low" | "unknown" {
  const numVal = parseFloat(value);
  if (isNaN(numVal)) return "unknown";

  const rangeMatch = refRange.match(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (!rangeMatch) return "unknown";

  const min = parseFloat(rangeMatch[1]);
  const max = parseFloat(rangeMatch[2]);

  if (numVal > max) return "high";
  if (numVal < min) return "low";
  return "unknown";
}

export function AbnormalHighlight({ value }: AbnormalHighlightProps) {
  const severityStyle = SEVERITY_STYLES[value.severity] ?? SEVERITY_STYLES.mild;
  const severityLabel = SEVERITY_LABELS[value.severity] ?? value.severity;
  const trend = getValueTrend(value.value, value.reference_range);

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 px-4 py-3 border-b border-border last:border-0 border-l-2",
        severityStyle
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-semibold">{value.parameter}</p>
          <span className="text-xs font-medium opacity-75">{severityLabel}</span>
        </div>
        <p className="text-xs opacity-80 mt-0.5">{value.clinical_significance}</p>
        <p className="text-xs opacity-70 mt-0.5">
          Reference: {value.reference_range} {value.unit}
        </p>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0">
        <p className="text-base font-bold">
          {value.value}
          {value.unit && <span className="text-xs font-normal ml-1">{value.unit}</span>}
        </p>
        {trend === "high" && <TrendingUp className="h-4 w-4" />}
        {trend === "low" && <TrendingDown className="h-4 w-4" />}
      </div>
    </div>
  );
}
