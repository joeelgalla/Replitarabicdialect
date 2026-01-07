import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ThemeToggle } from "@/components/theme-toggle";
import { ContextSelector } from "@/components/context-selector";
import { TextInputArea } from "@/components/text-input-area";
import { QuickCard } from "@/components/quick-card";
import { DeepAnalysisPanel } from "@/components/deep-analysis-panel";
import { SavedWordsList } from "@/components/saved-words-list";
import { useToast } from "@/hooks/use-toast";
import { BookOpen } from "lucide-react";
import type { DialectType, QuickAnalysis, DeepAnalysis, SavedWord } from "@shared/schema";

export default function Home() {
  const { toast } = useToast();
  const [context, setContext] = useState<DialectType>("auto");
  const [inputText, setInputText] = useState("");
  const [selection, setSelection] = useState<{ text: string; rect: DOMRect } | null>(null);
  const [quickAnalysis, setQuickAnalysis] = useState<QuickAnalysis | null>(null);
  const [deepAnalysis, setDeepAnalysis] = useState<DeepAnalysis | null>(null);
  const [showDeepPanel, setShowDeepPanel] = useState(false);
  const [cardPosition, setCardPosition] = useState({ x: 0, y: 0 });

  const { data: savedWords = [], isLoading: savedWordsLoading } = useQuery<SavedWord[]>({
    queryKey: ["/api/saved-words"],
  });

  const quickAnalyzeMutation = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/analyze/quick", { text, context });
      return res.json() as Promise<QuickAnalysis>;
    },
    onSuccess: (data) => {
      setQuickAnalysis(data);
    },
    onError: () => {
      toast({
        title: "Analysis failed",
        description: "Could not analyze the selected text",
        variant: "destructive",
      });
    },
  });

  const deepAnalyzeMutation = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/analyze/deep", { text, context });
      return res.json() as Promise<DeepAnalysis>;
    },
    onSuccess: (data) => {
      setDeepAnalysis(data);
    },
    onError: () => {
      toast({
        title: "Deep analysis failed",
        description: "Could not complete the deep analysis",
        variant: "destructive",
      });
    },
  });

  const saveWordMutation = useMutation({
    mutationFn: async (word: Omit<SavedWord, "id" | "savedAt" | "lookupCount">) => {
      const res = await apiRequest("POST", "/api/saved-words", word);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-words"] });
      toast({
        title: "Word saved",
        description: "Added to your vocabulary list",
      });
    },
  });

  const removeWordMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/saved-words/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/saved-words"] });
    },
  });

  const handleSelectionChange = useCallback(
    (sel: { text: string; rect: DOMRect } | null) => {
      if (sel && sel.text.length > 0) {
        setSelection(sel);
        setCardPosition({ x: sel.rect.left, y: sel.rect.bottom });
        setQuickAnalysis(null);
        quickAnalyzeMutation.mutate(sel.text);
      }
    },
    [context]
  );

  const handleCloseQuickCard = useCallback(() => {
    setSelection(null);
    setQuickAnalysis(null);
  }, []);

  const handleAnalyzeMore = useCallback(() => {
    if (selection?.text) {
      setShowDeepPanel(true);
      deepAnalyzeMutation.mutate(selection.text);
    }
  }, [selection]);

  const handleSaveWord = useCallback(() => {
    if (quickAnalysis) {
      saveWordMutation.mutate({
        surfaceForm: quickAnalysis.surfaceForm,
        normalizedForm: quickAnalysis.normalizedForm,
        romanization: quickAnalysis.romanization,
        primaryMeaning: quickAnalysis.primaryMeaning,
        detectedDialects: quickAnalysis.detectedDialects,
      });
    }
  }, [quickAnalysis]);

  const isWordSaved = quickAnalysis
    ? savedWords.some((w) => w.normalizedForm === quickAnalysis.normalizedForm)
    : false;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-testid='card-quick-analysis']") && !target.closest("textarea")) {
        handleCloseQuickCard();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCloseQuickCard();
        setShowDeepPanel(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [handleCloseQuickCard]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <h1 className="text-lg font-semibold" data-testid="text-app-title">
              Arabic Dialect Learner
            </h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-[1fr_300px] gap-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Context
              </label>
              <ContextSelector value={context} onChange={setContext} />
            </div>

            <TextInputArea
              value={inputText}
              onChange={setInputText}
              onSelectionChange={handleSelectionChange}
            />
          </div>

          <aside className="hidden lg:block">
            <SavedWordsList
              words={savedWords}
              onRemove={(id) => removeWordMutation.mutate(id)}
              isLoading={savedWordsLoading}
            />
          </aside>
        </div>

        <div className="lg:hidden mt-8">
          <SavedWordsList
            words={savedWords}
            onRemove={(id) => removeWordMutation.mutate(id)}
            isLoading={savedWordsLoading}
          />
        </div>
      </main>

      {selection && (
        <QuickCard
          analysis={quickAnalysis}
          isLoading={quickAnalyzeMutation.isPending}
          position={cardPosition}
          onClose={handleCloseQuickCard}
          onAnalyzeMore={handleAnalyzeMore}
          onSave={handleSaveWord}
          isSaved={isWordSaved}
        />
      )}

      <DeepAnalysisPanel
        open={showDeepPanel}
        onOpenChange={setShowDeepPanel}
        analysis={deepAnalysis}
        isLoading={deepAnalyzeMutation.isPending}
      />
    </div>
  );
}
