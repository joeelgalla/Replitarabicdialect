# Arabic Dialect Learning App - Design Guidelines

## Design Approach

**System**: Minimal Design System inspired by Linear and Notion
**Rationale**: Utility-focused learning tool requiring instant performance, clear information hierarchy, and minimal cognitive load. Clean, distraction-free interface optimizes for reading comprehension and rapid interaction.

## Typography System

**Font Families**:
- Arabic Content: "Noto Sans Arabic" (Google Fonts) - Regular, Medium, SemiBold
- English UI/Labels: "Inter" (Google Fonts) - Regular, Medium, SemiBold
- Romanization: "Inter" - Regular, Medium (distinct from labels)

**Hierarchy**:
- Arabic text input: 18-20px, Regular weight, generous line-height (1.8)
- Quick Card Arabic: 24px, Medium weight
- Quick Card English/Romanization: 16px, Regular
- Deep Analysis headings: 14px, SemiBold, uppercase tracking
- Dialect labels: 12px, Medium, uppercase
- Body text/descriptions: 14px, Regular

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 3, 4, 6, 8, 12, 16
- Micro spacing (inline elements): 2, 3
- Component internal: 4, 6
- Between sections: 8, 12
- Major sections: 16

**Container Structure**:
- Main content area: max-w-4xl centered
- Text input box: Full width of container
- Quick Card: max-w-md, positioned near highlighted text
- Deep Analysis: max-w-3xl modal/panel

## Component Library

### Text Input Area
- Large textarea, minimum height 200px on desktop, 150px mobile
- Subtle border, generous internal padding (p-6)
- Right-to-left support enabled
- No background distractions
- Context selector as minimal pill buttons above input

### Context Selector
- Horizontal pill group: Auto | Quran | MSA | Egyptian | Levantine
- Active state: filled with subtle visual weight
- Compact spacing between pills (gap-2)

### Quick Card (Stage 1)
- Floating card appearing near selection point
- Clean white surface with subtle shadow
- Structure (top to bottom):
  - Arabic word (prominent, 24px)
  - Romanization (muted, 16px, slight letter-spacing)
  - English meaning (14px, Regular)
  - Dialect badge(s) (small pills, 12px)
  - "Analyze more" button (full-width, subtle)
- Internal padding: p-4
- Rounded corners (rounded-lg)
- Max-width: 320px

### Deep Analysis Panel
- Modal overlay or side panel (desktop can use panel, mobile uses modal)
- Three-column comparison table:
  - Column headers: Quranic/MSA | Egyptian | Levantine
  - Row structure: Spelling | Pronunciation | Meaning | Confidence
- Use skeleton loaders during async loading (animated pulse)
- Tashkeel section as separate expandable card
- Usage notes in subtle callout box

### Dialect Badges
- Small rounded pills
- Minimal height (h-6)
- Uppercase text (text-xs)
- Horizontal layout when multiple (gap-2)

### Saved Words Indicator
- Floating action button or persistent bottom bar
- Word count badge
- Subtle, non-intrusive placement

## Interaction Patterns

**Highlight Behavior**:
- Quick Card appears with 100ms delay after selection
- Position: Adjacent to selected text, never obscuring it
- Dismiss: Click outside or ESC key
- No animation overhead - simple fade-in (150ms)

**Deep Analysis Trigger**:
- Single button in Quick Card
- Loading state: immediate button feedback, then skeleton content
- Panel slides in from right (desktop) or bottom (mobile)

**Text Selection**:
- Preserve native browser selection styling
- Quick Card appears without blocking selection

## Responsive Behavior

**Desktop (≥1024px)**:
- Two-column layout possible: input left, saved words right
- Deep analysis as side panel (w-96)
- Context selector horizontal

**Tablet (768-1023px)**:
- Single column, full-width input
- Deep analysis as overlay panel

**Mobile (<768px)**:
- Stack all elements
- Quick Card centers on screen (not positioned near text)
- Deep analysis full-screen modal
- Context selector wraps if needed

## Performance Considerations

- Minimize shadows and effects
- No continuous animations
- Quick Card uses simple transform/opacity only
- Deep analysis loads progressively (headers → content)
- Cache previous lookups visually (subtle indicator on re-highlight)

## Accessibility

- High contrast text throughout
- Focus indicators on all interactive elements
- Keyboard navigation: Tab through context pills, Enter to analyze
- ARIA labels on dialect badges and analysis sections
- Screen reader friendly romanization output

## Images

**No hero images** - This is a utility-first application where immediate functionality takes priority over visual marketing. The text input area serves as the "hero" focal point.