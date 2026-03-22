"use client";

import { useState } from "react";
import { SymptomAnalysis } from "@/types";
import { SymptomChecker } from "@/components/symptoms/symptom-checker";
import { ConditionCard } from "@/components/symptoms/condition-card";
import { UrgencyBadge } from "@/components/symptoms/urgency-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RotateCcw, Info } from "lucide-react";

export default function SymptomsPage() {
  const [analysis, setAnalysis] = useState<SymptomAnalysis | null>(null);

  if (analysis) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-text-primary">Symptom Analysis Results</h1>
          <Button variant="secondary" onClick={() => setAnalysis(null)}>
            <RotateCcw className="h-4 w-4" />
            New Analysis
          </Button>
        </div>

        <UrgencyBadge
          urgency={analysis.urgency_level}
          reason={analysis.urgency_reason}
        />

        {analysis.immediate_actions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Immediate Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {analysis.immediate_actions.map((action, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-text-muted">
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary-light text-primary text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    {action}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <div>
          <h2 className="text-base font-semibold text-text-primary mb-3">
            Possible Conditions ({analysis.possible_conditions.length})
          </h2>
          <div className="space-y-3">
            {analysis.possible_conditions.map((condition, i) => (
              <ConditionCard key={i} condition={condition} rank={i + 1} />
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-bg border border-border px-4 py-3 flex items-start gap-3">
          <Info className="h-4 w-4 text-text-muted flex-shrink-0 mt-0.5" />
          <p className="text-xs text-text-muted">{analysis.disclaimer}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-text-primary">Symptom Checker</h1>
        <p className="text-sm text-text-muted mt-1">
          Describe your symptoms and receive AI-powered analysis. Not a substitute for professional medical advice.
        </p>
      </div>
      <SymptomChecker onResult={setAnalysis} />
    </div>
  );
}
