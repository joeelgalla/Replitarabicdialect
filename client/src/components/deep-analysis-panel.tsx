import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DialectBadge } from "./dialect-badge";
import { Info } from "lucide-react";
import type { DeepAnalysis, DialectType } from "@shared/schema";

interface DeepAnalysisPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  analysis: DeepAnalysis | null;
  isLoading: boolean;
}

const confidenceColors: Record<string, string> = {
  high: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
  low: "bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200",
  na: "bg-muted text-muted-foreground",
};

export function DeepAnalysisPanel({
  open,
  onOpenChange,
  analysis,
  isLoading,
}: DeepAnalysisPanelProps) {
  const dialectOrder: DialectType[] = ["quran", "msa", "egyptian", "levantine"];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-full sm:max-w-lg overflow-y-auto"
        data-testid="panel-deep-analysis"
      >
        <SheetHeader className="mb-6">
          <SheetTitle className="flex items-center gap-3">
            {isLoading ? (
              <Skeleton className="h-8 w-40" />
            ) : (
              <>
                <span className="font-arabic text-2xl" dir="rtl">
                  {analysis?.surfaceForm}
                </span>
              </>
            )}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Dialect Comparison
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-4 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {dialectOrder.map((dialect) => {
                    const comparison = analysis?.comparisons.find(
                      (c) => c.dialect === dialect
                    );
                    if (!comparison) return null;

                    return (
                      <div
                        key={dialect}
                        className="p-4"
                        data-testid={`comparison-${dialect}`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <DialectBadge dialect={dialect} />
                          <Badge
                            variant="secondary"
                            className={`${confidenceColors[comparison.confidence]} text-[10px] uppercase no-default-active-elevate`}
                          >
                            {comparison.confidence === "na"
                              ? "N/A"
                              : comparison.confidence}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex gap-2">
                            <span className="text-muted-foreground w-24 shrink-0">
                              Spelling:
                            </span>
                            <span className="font-arabic" dir="rtl">
                              {comparison.spelling || "—"}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-muted-foreground w-24 shrink-0">
                              Pronunciation:
                            </span>
                            <span className="tracking-wide">
                              {comparison.pronunciation || "—"}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-muted-foreground w-24 shrink-0">
                              Meaning:
                            </span>
                            <span>{comparison.meaning || "—"}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Tashkeel Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-12 w-full" />
              ) : (
                <div className="text-sm">
                  {analysis?.tashkeelAnalysis.present ? (
                    <p>{analysis.tashkeelAnalysis.details}</p>
                  ) : (
                    <p className="text-muted-foreground">
                      No diacritical marks present in the selected text.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {(isLoading || analysis?.usageNotes) && (
            <Card className="bg-accent/50 border-accent-border">
              <CardContent className="p-4">
                {isLoading ? (
                  <Skeleton className="h-16 w-full" />
                ) : (
                  <div className="flex gap-3">
                    <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium mb-1">Usage Notes</p>
                      <p className="text-muted-foreground">
                        {analysis?.usageNotes}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
