import { CheckCircle, AlertCircle, Info, Calendar } from "lucide-react";
import { ReportAnalysis } from "@/types";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { AbnormalHighlight } from "./abnormal-highlight";
import { formatDateTime } from "@/lib/utils";

interface ReportAnalysisProps {
  analysis: ReportAnalysis;
  showDoctorSummary?: boolean;
}

export function ReportAnalysisDisplay({
  analysis,
  showDoctorSummary = false,
}: ReportAnalysisProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>AI Analysis Summary</CardTitle>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-success" />
            <span className="text-xs text-text-muted">
              Confidence: {Math.round(analysis.confidence_score * 100)}%
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Info className="h-4 w-4 text-primary" />
              <p className="text-sm font-medium text-text-primary">Plain Language Summary</p>
            </div>
            <p className="text-sm text-text-muted leading-relaxed">{analysis.patient_summary}</p>
          </div>

          {showDoctorSummary && (
            <div className="border-t border-border pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Info className="h-4 w-4 text-purple-600" />
                <p className="text-sm font-medium text-text-primary">Clinical Summary</p>
              </div>
              <p className="text-sm text-text-muted leading-relaxed">{analysis.doctor_summary}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {analysis.key_findings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Key Findings</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.key_findings.map((finding, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-text-muted">{finding}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {analysis.abnormal_values.length > 0 && (
        <Card noPadding>
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-warning" />
              <h3 className="text-base font-semibold text-text-primary">
                Abnormal Values ({analysis.abnormal_values.length})
              </h3>
            </div>
          </div>
          <div>
            {analysis.abnormal_values.map((abnormal, i) => (
              <AbnormalHighlight key={i} value={abnormal} />
            ))}
          </div>
        </Card>
      )}

      {analysis.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary-light text-primary text-xs font-bold mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-sm text-text-muted">{rec}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {analysis.follow_up_required && (
        <div className="rounded-lg bg-warning-light border border-warning px-4 py-3 flex items-start gap-3">
          <Calendar className="h-5 w-5 text-warning-dark flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-warning-dark">Follow-up Required</p>
            {analysis.follow_up_timeframe && (
              <p className="text-xs text-warning-dark mt-0.5">
                Recommended within: {analysis.follow_up_timeframe}
              </p>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-text-muted text-center">
        Analyzed {formatDateTime(analysis.analyzed_at)} &bull; Model v{analysis.model_version}
      </p>
    </div>
  );
}
