import '@acme/ui';

interface Props {
  value?: number;
  max?: number;
  readonly?: boolean;
  label?: string;
}

export default function render(mount: HTMLElement, props: Props) {
  const rating = document.createElement('acme-rating');
  rating.value = props.value ?? 3;
  rating.max = props.max ?? 5;
  rating.readonly = props.readonly ?? false;
  rating.textContent = props.label ?? '';
  mount.append(rating);
}
