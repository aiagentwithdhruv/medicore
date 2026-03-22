"use client";

import { useState } from "react";
import { Plus, X, Send } from "lucide-react";
import { SymptomAnalysis } from "@/types";
import { symptomsService, SymptomAnalysisRequest } from "@/services/symptoms";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LoadingPage } from "@/components/ui/loading";
import { ApiRequestError } from "@/lib/api";
import { cn } from "@/lib/utils";

interface SymptomCheckerProps {
  onResult?: (analysis: SymptomAnalysis) => void;
}

const COMMON_SYMPTOMS = [
  "Headache", "Fever", "Cough", "Shortness of breath", "Chest pain",
  "Fatigue", "Nausea", "Vomiting", "Diarrhea", "Abdominal pain",
  "Dizziness", "Sore throat", "Runny nose", "Back pain", "Joint pain",
];

export function SymptomChecker({ onResult }: SymptomCheckerProps) {
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [customSymptom, setCustomSymptom] = useState("");
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState<"mild" | "moderate" | "severe">("mild");
  const [context, setContext] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addSymptom = (symptom: string) => {
    const trimmed = symptom.trim();
    if (trimmed && !symptoms.includes(trimmed)) {
      setSymptoms((prev) => [...prev, trimmed]);
    }
  };

  const removeSymptom = (symptom: string) => {
    setSymptoms((prev) => prev.filter((s) => s !== symptom));
  };

  const handleAddCustom = () => {
    addSymptom(customSymptom);
    setCustomSymptom("");
  };

  const handleSubmit = async () => {
    if (symptoms.length === 0) {
      setError("Please add at least one symptom.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const request: SymptomAnalysisRequest = {
        symptoms,
        duration: duration || undefined,
        severity,
        additional_context: context || undefined,
      };
      const result = await symptomsService.analyze(request);
      onResult?.(result);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.detail);
      } else {
        setError("Analysis failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingPage message="Analyzing your symptoms with AI..." />;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>What symptoms are you experiencing?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
              Common Symptoms
            </p>
            <div className="flex flex-wrap gap-2">
              {COMMON_SYMPTOMS.map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    symptoms.includes(s) ? removeSymptom(s) : addSymptom(s)
                  }
                  className={cn(
                    "rounded-full px-3 py-1 text-sm border transition-colors",
                    symptoms.includes(s)
                      ? "bg-primary text-white border-primary"
                      : "bg-surface text-text-muted border-border hover:border-primary hover:text-primary"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Add custom symptom..."
              value={customSymptom}
              onChange={(e) => setCustomSymptom(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddCustom()}
              className="flex-1"
            />
            <Button variant="secondary" onClick={handleAddCustom} size="md">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {symptoms.length > 0 && (
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wide mb-2">
                Selected ({symptoms.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {symptoms.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full bg-primary-light text-primary px-3 py-1 text-sm"
                  >
                    {s}
                    <button
                      onClick={() => removeSymptom(s)}
                      className="ml-1 rounded-full hover:bg-primary hover:text-white transition-colors"
                      aria-label={`Remove ${s}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Additional Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="How long have you had these symptoms?"
            placeholder="e.g., 2 days, since yesterday morning"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />

          <Select
            label="How severe are your symptoms?"
            value={severity}
            onChange={(e) =>
              setSeverity(e.target.value as "mild" | "moderate" | "severe")
            }
            options={[
              { value: "mild", label: "Mild — noticeable but manageable" },
              { value: "moderate", label: "Moderate — affecting daily activities" },
              { value: "severe", label: "Severe — unable to function normally" },
            ]}
          />

          <Textarea
            label="Any additional context? (optional)"
            placeholder="Existing conditions, medications, recent travel, potential exposures..."
            value={context}
            onChange={(e) => setContext(e.target.value)}
          />
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg bg-error-light border border-error px-4 py-3">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      <Button
        onClick={handleSubmit}
        disabled={symptoms.length === 0}
        className="w-full"
        size="lg"
      >
        <Send className="h-4 w-4" />
        Analyze Symptoms
      </Button>

      <p className="text-xs text-text-muted text-center">
        This AI analysis is for informational purposes only and does not replace professional medical advice.
      </p>
    </div>
  );
}
