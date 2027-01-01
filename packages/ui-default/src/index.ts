/**
 * The default Showdeck UI adapter: plain React and CSS modules, styled only with --sd-* tokens.
 * Accessible (labels, focus rings, keyboard navigation in NavTree and Tabs) and RTL-safe.
 */
// The default tokens: part of the prebuilt shell's stylesheet.
import './tokens.css';
import type { ShowdeckUI } from '@showdeckjs/core';
import {
  AppShell,
  Badge,
  Button,
  Callout,
  Card,
  CodeBlock,
  Dialog,
  IconButton,
  Link,
  NumberField,
  Select,
  Switch,
  Table,
  TextField,
  Tooltip,
} from './components.tsx';
import { NavTree } from './NavTree.tsx';
import { Tabs } from './Tabs.tsx';

export const defaultUI: ShowdeckUI = {
  AppShell,
  Card,
  NavTree,
  Tabs,
  Link,
  Button,
  IconButton,
  Switch,
  Select,
  TextField,
  NumberField,
  Badge,
  Table,
  Callout,
  Tooltip,
  CodeBlock,
  Dialog,
};

export default defaultUI;
export { Icon } from './icons.tsx';
