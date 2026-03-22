import { PossibleCondition } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ConditionCardProps {
  condition: PossibleCondition;
  rank: number;
}

function ConfidenceBar({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  let barColor = "bg-success";
  if (pct < 40) barColor = "bg-text-muted";
  else if (pct < 70) barColor = "bg-warning";

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-medium text-text-muted w-8 text-right">{pct}%</span>
    </div>
  );
}

export function ConditionCard({ condition, rank }: ConditionCardProps) {
  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary-light text-primary text-xs font-bold">
            {rank}
          </span>
          <div>
            <p className="text-sm font-semibold text-text-primary">{condition.name}</p>
            {condition.icd10_code && (
              <p className="text-xs text-text-muted font-mono">ICD-10: {condition.icd10_code}</p>
            )}
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-text-muted mb-1">Confidence</p>
        <ConfidenceBar confidence={condition.confidence} />
      </div>

      <p className="text-sm text-text-muted">{condition.description}</p>

      {condition.symptoms_match.length > 0 && (
        <div>
          <p className="text-xs font-medium text-text-muted mb-1.5">Matching Symptoms</p>
          <div className="flex flex-wrap gap-1.5">
            {condition.symptoms_match.map((s) => (
              <span
                key={s}
                className="inline-flex rounded-full bg-success-light text-success-dark px-2 py-0.5 text-xs"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      {condition.when_to_seek_care && (
        <div className="rounded-lg bg-warning-light border border-warning px-3 py-2">
          <p className="text-xs font-medium text-warning-dark">When to seek care</p>
          <p className="text-xs text-warning-dark mt-0.5">{condition.when_to_seek_care}</p>
        </div>
      )}
    </Card>
  );
}
