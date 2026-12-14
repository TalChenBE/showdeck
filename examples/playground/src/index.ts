// Valence: a design system built the atomic way. Tokens first, then atoms, molecules, organisms
// and templates. Pages are examples in the docs, not exports.
import './tokens/theme.ts';
import './elements.ts';

// Tokens
export {
  palette,
  primitives,
  space,
  radius,
  typography,
  motion,
  light,
  dark,
  pick,
} from './tokens/tokens.ts';

// Atoms
export { Avatar, initials, type AvatarProps } from './components/Avatar/Avatar';
export { Badge, type BadgeProps, type Tone } from './components/Badge/Badge';
export { Button, type ButtonProps } from './components/Button/Button';
export { Icon, icons, type IconName, type IconProps } from './components/Icon/Icon';
export { Input, type InputProps } from './components/Input/Input';
export { Label, type LabelProps } from './components/Label/Label';
export { Skeleton, type SkeletonProps } from './components/Skeleton/Skeleton';
export { Switch, type SwitchProps } from './components/Switch/Switch';
export type { VlRating } from './components/Rating/vl-rating';

// Molecules
export { Alert, type AlertProps } from './components/Alert/Alert';
export { FormField, type FormFieldProps } from './components/FormField/FormField';
export { Persona, type PersonaProps } from './components/Persona/Persona';
export { SearchField, type SearchFieldProps } from './components/SearchField/SearchField';
export { Stat, type StatProps } from './components/Stat/Stat';

// Organisms
export { Header, type HeaderLink, type HeaderProps } from './components/Header/Header';
export { PricingCard, type PricingCardProps } from './components/PricingCard/PricingCard';
export { SideNav, type SideNavItem, type SideNavProps } from './components/SideNav/SideNav';
export {
  SignInForm,
  type SignInFormProps,
  type SignInValues,
} from './components/SignInForm/SignInForm';
export { TeamTable, type Member, type TeamTableProps } from './components/TeamTable/TeamTable';

// Templates
export { AuthTemplate, type AuthTemplateProps } from './components/AuthTemplate/AuthTemplate';
export {
  DashboardTemplate,
  type DashboardTemplateProps,
} from './components/DashboardTemplate/DashboardTemplate';
