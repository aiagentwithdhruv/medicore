"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { VitalReading, VitalType } from "@/types";
import { VITAL_TYPE_LABELS, VITAL_NORMAL_RANGES, VITAL_TYPE_COLORS } from "@/lib/constants";
import { formatTime, formatVitalValue, getVitalUnit } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { Activity } from "lucide-react";

interface VitalsChartProps {
  readings: VitalReading[];
  vitalType: VitalType;
  height?: number;
}

interface ChartDataPoint {
  time: string;
  value: number;
  isAbnormal: boolean;
}

export function VitalsChart({ readings, vitalType, height = 200 }: VitalsChartProps) {
  const label = VITAL_TYPE_LABELS[vitalType];
  const unit = getVitalUnit(vitalType);
  const color = VITAL_TYPE_COLORS[vitalType];
  const range = VITAL_NORMAL_RANGES[vitalType];

  const sortedReadings = [...readings]
    .filter((r) => r.vital_type === vitalType)
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());

  const data: ChartDataPoint[] = sortedReadings.map((r) => ({
    time: formatTime(r.recorded_at),
    value: r.value,
    isAbnormal: r.is_abnormal,
  }));

  if (data.length === 0) {
    return (
      <div className="bg-surface border border-border rounded-lg p-4">
        <h4 className="text-sm font-semibold text-text-primary mb-3">{label}</h4>
        <EmptyState
          icon={Activity}
          title="No readings"
          description="No data available for this vital sign."
        />
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-text-primary">{label}</h4>
        <span className="text-xs text-text-muted">{unit}</span>
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748B" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            formatter={(value: number) => [
              `${formatVitalValue(value, vitalType)} ${unit}`,
              label,
            ]}
          />
          {range.min > 0 && (
            <ReferenceLine y={range.min} stroke="#DC2626" strokeDasharray="3 3" strokeOpacity={0.5} />
          )}
          {range.max < 999 && (
            <ReferenceLine y={range.max} stroke="#DC2626" strokeDasharray="3 3" strokeOpacity={0.5} />
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={{ r: 3, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: color }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
