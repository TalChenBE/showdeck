/**
 * The UI adapter interface. The shell renders every visual piece through these components
 * (via `useUI()`), so a team can plug in its own component library later.
 *
 * A custom adapter may implement any subset; missing entries fall back to `@showdeckjs/ui-default`.
 */
import type { FC, ReactElement, ReactNode } from 'react';

export type IconName =
  | 'copy'
  | 'check'
  | 'code'
  | 'edit'
  | 'reset'
  | 'share'
  | 'sun'
  | 'moon'
  | 'ltr'
  | 'rtl'
  | 'external'
  | 'search'
  | 'close'
  | 'menu'
  | 'background'
  | 'viewport';

export interface NavItem {
  id: string;
  label: ReactNode;
  href?: string;
  children?: NavItem[];
}

export interface Column {
  id: string;
  label: ReactNode;
}

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface ShowdeckUI {
  // layout
  /**
   * The page frame. `path` is the current page's path: a narrow-screen menu that folds the
   * sidebar away should close when it changes.
   */
  AppShell: FC<{ header: ReactNode; sidebar?: ReactNode; path?: string; children: ReactNode }>;
  Card: FC<{ title?: ReactNode; href?: string; children?: ReactNode }>;
  // navigation
  NavTree: FC<{
    items: NavItem[];
    activeId?: string;
    onSelect: (id: string) => void;
    /** Addition to the spec: accessible name of the tree. */
    label?: string;
  }>;
  Tabs: FC<{
    items: { id: string; label: ReactNode }[];
    value: string;
    onChange: (id: string) => void;
    /** Addition to the spec: accessible name of the tab list. */
    label?: string;
  }>;
  Link: FC<{ href: string; children: ReactNode }>;
  // inputs (used by the controls panel)
  Button: FC<{
    variant?: 'primary' | 'secondary' | 'ghost';
    onClick?: () => void;
    children: ReactNode;
  }>;
  IconButton: FC<{ icon: IconName; label: string; onClick?: () => void }>;
  Switch: FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }>;
  Select: FC<{
    value: string;
    options: { value: string; label: string }[];
    onChange: (v: string) => void;
    label: string;
  }>;
  TextField: FC<{
    value: string;
    onChange: (v: string) => void;
    label: string;
    multiline?: boolean;
    /** Addition to the spec: lets color and date controls use the same field. */
    type?: 'text' | 'color' | 'date';
  }>;
  NumberField: FC<{
    value: number;
    onChange: (v: number) => void;
    label: string;
    min?: number;
    max?: number;
    step?: number;
  }>;
  // display
  Badge: FC<{ tone: Tone; children: ReactNode }>;
  Table: FC<{
    columns: Column[];
    rows: Record<string, ReactNode>[];
    /** Addition to the spec: accessible name of the table. */
    label?: string;
  }>;
  Callout: FC<{ tone: 'info' | 'warning' | 'danger'; children: ReactNode }>;
  Tooltip: FC<{ content: ReactNode; children: ReactElement }>;
  // additions to the spec (see PLAN.md 1.2 #17)
  /**
   * Code panel. `language` is a hint; `label` is the accessible name. The optional rest:
   * `title` is a short visible heading (a file name), `actions` go in the header (the shell's Copy
   * button), and `children` is `code` already highlighted by the shell. Adapters that ignore
   * `children` show `code` as plain text; adapters must render `actions`.
   */
  CodeBlock: FC<{
    code: string;
    language?: string;
    label?: string;
    title?: string;
    actions?: ReactNode;
    children?: ReactNode;
  }>;
  /** Modal dialog (search). */
  Dialog: FC<{ open: boolean; onClose: () => void; label: string; children: ReactNode }>;
  // layout slots: optional parts of the page frame; the default adapter has none
  /** Extra header items, before search: a GitHub link, a version menu. */
  HeaderActions?: FC<SlotProps>;
  /** Below the content of every page. */
  Footer?: FC<SlotProps>;
  /** Replaces the home page's content; the header and the rest of the frame stay. */
  HomePage?: FC<SlotProps>;
}

/** The site's own blocks, handed to layout slots so a custom page looks like the rest of the site. */
export interface SiteBlocks {
  /** Code as docs pages show it: highlighted, with its file name, Copy, and folding when long. */
  Code: FC<{ code: string; language?: string; title?: string; fold?: boolean }>;
  /** A deck with its preview, framework tabs and code: `<Example>` in MDX. */
  Example: FC<{
    id: string;
    product?: string;
    component?: string;
    variant?: string;
    hideCode?: boolean;
  }>;
}

/** Props of the layout slots. */
export interface SlotProps {
  blocks: SiteBlocks;
  /**
   * The site's base URL, with its trailing slash: `/` or, for example, `/docs/`. Build links and
   * iframe URLs from it (`${base}preview.html?...`): a relative URL breaks when the address has
   * no trailing slash.
   */
  base: string;
}

/** What a consumer's `ui` module default-exports. */
export type ShowdeckUIAdapter = Partial<ShowdeckUI>;
