import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DialectBadgeList } from "./dialect-badge";
import { Bookmark, ChevronRight, X } from "lucide-react";
import type { QuickAnalysis } from "@shared/schema";

interface QuickCardProps {
  analysis: QuickAnalysis | null;
  isLoading: boolean;
  position: { x: number; y: number };
  onClose: () => void;
  onAnalyzeMore: () => void;
  onSave: () => void;
  isSaved: boolean;
}

export function QuickCard({
  analysis,
  isLoading,
  position,
  onClose,
  onAnalyzeMore,
  onSave,
  isSaved,
}: QuickCardProps) {
  return (
    <div
      className="fixed z-50 animate-in fade-in-0 zoom-in-95 duration-150"
      style={{
        left: Math.min(position.x, window.innerWidth - 340),
        top: Math.min(position.y + 10, window.innerHeight - 300),
      }}
    >
      <Card className="w-80 shadow-lg border-card-border" data-testid="card-quick-analysis">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="flex-1 min-w-0">
              {isLoading ? (
                <Skeleton className="h-8 w-32 mb-2" />
              ) : (
                <h3
                  className="font-arabic text-2xl font-medium leading-tight text-foreground"
                  dir="rtl"
                  data-testid="text-arabic-word"
                >
                  {analysis?.surfaceForm}
                </h3>
              )}
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              className="h-7 w-7 -mr-1 -mt-1"
              data-testid="button-close-quick-card"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {isLoading ? (
            <>
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-4 w-40 mb-3" />
              <Skeleton className="h-5 w-20" />
            </>
          ) : analysis ? (
            <>
              <p
                className="text-sm text-muted-foreground tracking-wide mb-1"
                data-testid="text-romanization"
              >
                {analysis.romanization}
              </p>
              <p className="text-sm text-foreground mb-3" data-testid="text-meaning">
                {analysis.primaryMeaning}
              </p>
              <div className="mb-4">
                <DialectBadgeList dialects={analysis.detectedDialects} size="sm" />
              </div>
            </>
          ) : null}

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="flex-1 justify-between"
              onClick={onAnalyzeMore}
              disabled={isLoading}
              data-testid="button-analyze-more"
            >
              Analyze more
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
            <Button
              size="icon"
              variant={isSaved ? "default" : "outline"}
              onClick={onSave}
              disabled={isLoading}
              data-testid="button-save-word"
              aria-label={isSaved ? "Word saved" : "Save word"}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
