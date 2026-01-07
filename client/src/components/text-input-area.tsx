import { useRef, useCallback } from "react";
import { Textarea } from "@/components/ui/textarea";

interface TextInputAreaProps {
  value: string;
  onChange: (value: string) => void;
  onSelectionChange: (selection: { text: string; rect: DOMRect } | null) => void;
}

export function TextInputArea({ value, onChange, onSelectionChange }: TextInputAreaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleMouseUp = useCallback(() => {
    if (!textareaRef.current) return;

    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;

    if (start === end) {
      return;
    }

    const selectedText = value.substring(start, end).trim();
    if (!selectedText || selectedText.length === 0) {
      return;
    }

    const rect = textareaRef.current.getBoundingClientRect();
    const fakeRect = new DOMRect(
      rect.left + rect.width / 2 - 100,
      rect.top + 60,
      200,
      20
    );

    onSelectionChange({ text: selectedText, rect: fakeRect });
  }, [value, onSelectionChange]);

  const handleKeyUp = useCallback((e: React.KeyboardEvent) => {
    if (e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
      handleMouseUp();
    }
  }, [handleMouseUp]);

  return (
    <div className="w-full">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onMouseUp={handleMouseUp}
        onKeyUp={handleKeyUp}
        placeholder="الصق النص العربي هنا..."
        dir="rtl"
        data-testid="input-arabic-text"
        className="
          w-full min-h-[200px] md:min-h-[250px]
          font-arabic text-lg leading-relaxed
          p-6 resize-none
          bg-card border-card-border
          focus-visible:ring-1 focus-visible:ring-ring
          placeholder:text-muted-foreground/60
        "
        style={{ lineHeight: 1.8 }}
      />
      <p className="mt-2 text-xs text-muted-foreground">
        Highlight any word or phrase to see its meaning and dialect information
      </p>
    </div>
  );
}
