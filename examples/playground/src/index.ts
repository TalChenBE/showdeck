// Valence: a design system built the atomic way. Tokens first, then atoms, molecules, organisms
// and templates. Pages are examples in the docs, not exports.
import './theme.ts';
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
} from './tokens.ts';

// Atoms
export { Avatar, initials, type AvatarProps } from './atoms/Avatar/Avatar';
export { Badge, type BadgeProps, type Tone } from './atoms/Badge/Badge';
export { Button, type ButtonProps } from './atoms/Button/Button';
export { Icon, icons, type IconName, type IconProps } from './atoms/Icon/Icon';
export { Input, type InputProps } from './atoms/Input/Input';
export { Label, type LabelProps } from './atoms/Label/Label';
export { Skeleton, type SkeletonProps } from './atoms/Skeleton/Skeleton';
export { Switch, type SwitchProps } from './atoms/Switch/Switch';
export type { VlRating } from './atoms/Rating/vl-rating';

// Molecules
export { Alert, type AlertProps } from './molecules/Alert/Alert';
export { FormField, type FormFieldProps } from './molecules/FormField/FormField';
export { Persona, type PersonaProps } from './molecules/Persona/Persona';
export { SearchField, type SearchFieldProps } from './molecules/SearchField/SearchField';
export { Stat, type StatProps } from './molecules/Stat/Stat';

// Organisms
export { Header, type HeaderLink, type HeaderProps } from './organisms/Header/Header';
export { PricingCard, type PricingCardProps } from './organisms/PricingCard/PricingCard';
export { SideNav, type SideNavItem, type SideNavProps } from './organisms/SideNav/SideNav';
export {
  SignInForm,
  type SignInFormProps,
  type SignInValues,
} from './organisms/SignInForm/SignInForm';
export { TeamTable, type Member, type TeamTableProps } from './organisms/TeamTable/TeamTable';

// Templates
export { AuthTemplate, type AuthTemplateProps } from './templates/AuthTemplate/AuthTemplate';
export {
  DashboardTemplate,
  type DashboardTemplateProps,
} from './templates/DashboardTemplate/DashboardTemplate';
