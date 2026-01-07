import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DialectBadgeList } from "./dialect-badge";
import { Bookmark, Trash2 } from "lucide-react";
import type { SavedWord } from "@shared/schema";

interface SavedWordsListProps {
  words: SavedWord[];
  onRemove: (id: string) => void;
  isLoading?: boolean;
}

export function SavedWordsList({ words, onRemove, isLoading }: SavedWordsListProps) {
  if (words.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <Bookmark className="h-4 w-4" />
            Saved Words
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <Bookmark className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No saved words yet</p>
            <p className="text-xs mt-1">Highlight words and save them for later</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Bookmark className="h-4 w-4" />
            Saved Words
          </span>
          <span className="text-xs font-normal normal-case">
            {words.length} word{words.length !== 1 ? "s" : ""}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px] px-4 pb-4">
          <div className="space-y-3">
            {words.map((word) => (
              <div
                key={word.id}
                className="p-3 rounded-md bg-muted/50 hover-elevate group"
                data-testid={`saved-word-${word.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4
                    className="font-arabic text-lg font-medium leading-tight"
                    dir="rtl"
                  >
                    {word.surfaceForm}
                  </h4>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => onRemove(word.id)}
                    data-testid={`button-remove-word-${word.id}`}
                    aria-label="Remove word"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground tracking-wide mb-1">
                  {word.romanization}
                </p>
                <p className="text-sm mb-2">{word.primaryMeaning}</p>
                <DialectBadgeList dialects={word.detectedDialects} size="sm" />
                {word.lookupCount > 1 && (
                  <p className="text-[10px] text-muted-foreground mt-2">
                    Looked up {word.lookupCount} times
                  </p>
                )}
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
