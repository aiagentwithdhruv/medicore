import { TrendingDown, TrendingUp, Minus, AlertCircle } from "lucide-react";
import { VitalReading, VitalType } from "@/types";
import { VITAL_TYPE_LABELS, VITAL_NORMAL_RANGES } from "@/lib/constants";
import { formatVitalValue, formatRelativeTime, getVitalUnit } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface VitalsCardProps {
  vitalType: VitalType;
  reading?: VitalReading;
  className?: string;
}

function getTrendIcon(value: number, min: number, max: number) {
  if (value < min) return { icon: TrendingDown, color: "text-error" };
  if (value > max) return { icon: TrendingUp, color: "text-warning" };
  return { icon: Minus, color: "text-success" };
}

function getStatusColor(value: number, min: number, max: number): string {
  if (value < min * 0.85 || value > max * 1.15) return "text-error border-error-light";
  if (value < min || value > max) return "text-warning border-warning-light";
  return "text-success border-success-light";
}

export function VitalsCard({ vitalType, reading, className }: VitalsCardProps) {
  const label = VITAL_TYPE_LABELS[vitalType];
  const unit = getVitalUnit(vitalType);
  const range = VITAL_NORMAL_RANGES[vitalType];

  if (!reading) {
    return (
      <div
        className={cn(
          "bg-surface border border-border rounded-lg p-4 flex flex-col gap-2",
          className
        )}
      >
        <p className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</p>
        <div className="flex items-center gap-2 text-text-muted">
          <Minus className="h-4 w-4" />
          <span className="text-lg font-semibold">--</span>
          <span className="text-sm">{unit}</span>
        </div>
        <p className="text-xs text-text-muted">No data</p>
      </div>
    );
  }

  const { icon: TrendIcon, color: trendColor } = getTrendIcon(reading.value, range.min, range.max);
  const statusColor = getStatusColor(reading.value, range.min, range.max);
  const isAbnormal = reading.is_abnormal;

  return (
    <div
      className={cn(
        "bg-surface border rounded-lg p-4 flex flex-col gap-2",
        isAbnormal ? "border-warning" : "border-border",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</p>
        {isAbnormal && <AlertCircle className="h-4 w-4 text-warning" />}
      </div>

      <div className="flex items-end gap-2">
        <span className={cn("text-2xl font-bold", statusColor)}>
          {formatVitalValue(reading.value, vitalType)}
        </span>
        <span className="text-sm text-text-muted mb-0.5">{unit}</span>
        <TrendIcon className={cn("h-4 w-4 mb-1 ml-auto", trendColor)} />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-text-muted">
          Normal: {range.min}–{range.max} {unit}
        </p>
        <p className="text-xs text-text-muted">
          {formatRelativeTime(reading.recorded_at)}
        </p>
      </div>
    </div>
  );
}
