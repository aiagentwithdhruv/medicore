import { MedicalHistory as MedicalHistoryType } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { Pill, AlertTriangle, Heart, Scissors, Users, Activity } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

const TYPE_CONFIG: Record<string, {
  label: string;
  icon: React.ElementType;
  color: string;
}> = {
  condition: { label: "Conditions", icon: Activity, color: "text-error" },
  allergy: { label: "Allergies", icon: AlertTriangle, color: "text-warning-dark" },
  medication: { label: "Medications", icon: Pill, color: "text-primary" },
  surgery: { label: "Surgeries", icon: Scissors, color: "text-purple-600" },
  family_history: { label: "Family History", icon: Users, color: "text-text-muted" },
};

const SEVERITY_BADGE: Record<string, string> = {
  mild: "bg-blue-100 text-blue-700",
  moderate: "bg-warning-light text-warning-dark",
  severe: "bg-error-light text-error",
};

const STATUS_BADGE: Record<string, string> = {
  active: "bg-error-light text-error",
  resolved: "bg-success-light text-success",
  managed: "bg-warning-light text-warning-dark",
};

interface MedicalHistoryItemProps {
  item: MedicalHistoryType;
}

function MedicalHistoryItem({ item }: MedicalHistoryItemProps) {
  const config = TYPE_CONFIG[item.type];
  const Icon = config?.icon ?? Activity;

  return (
    <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
      <div className={cn("mt-0.5 flex-shrink-0", config?.color ?? "text-text-muted")}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-text-primary">{item.title}</p>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {item.severity && (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                  SEVERITY_BADGE[item.severity]
                )}
              >
                {item.severity}
              </span>
            )}
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                STATUS_BADGE[item.status]
              )}
            >
              {item.status}
            </span>
          </div>
        </div>
        {item.description && (
          <p className="text-xs text-text-muted mt-0.5">{item.description}</p>
        )}
        {item.icd10_code && (
          <p className="text-xs text-text-muted font-mono mt-0.5">ICD-10: {item.icd10_code}</p>
        )}
        <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
          {item.start_date && <span>Since {formatDate(item.start_date)}</span>}
          {item.end_date && <span>Until {formatDate(item.end_date)}</span>}
        </div>
        {item.notes && (
          <p className="text-xs text-text-muted mt-1 italic">{item.notes}</p>
        )}
      </div>
    </div>
  );
}

interface MedicalHistoryProps {
  history: MedicalHistoryType[];
}

export function MedicalHistoryView({ history }: MedicalHistoryProps) {
  const grouped = history.reduce<Record<string, MedicalHistoryType[]>>((acc, item) => {
    if (!acc[item.type]) acc[item.type] = [];
    acc[item.type].push(item);
    return acc;
  }, {});

  if (history.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No medical history"
        description="No medical history has been recorded yet."
      />
    );
  }

  return (
    <div className="space-y-4">
      {Object.entries(TYPE_CONFIG).map(([type, config]) => {
        const items = grouped[type];
        if (!items?.length) return null;

        const Icon = config.icon;
        return (
          <Card key={type}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Icon className={cn("h-4 w-4", config.color)} />
                <CardTitle>{config.label}</CardTitle>
                <Badge variant="muted">{items.length}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div>
                {items.map((item) => (
                  <MedicalHistoryItem key={item.id} item={item} />
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
