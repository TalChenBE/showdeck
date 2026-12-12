import '@acme/ui';

interface Props {
  value?: number;
  max?: number;
  readonly?: boolean;
  children?: string;
}

export default function Playground({ value, max, readonly, children }: Props) {
  return (
    <acme-rating value={value} max={max} readonly={readonly}>
      {children}
    </acme-rating>
  );
}
