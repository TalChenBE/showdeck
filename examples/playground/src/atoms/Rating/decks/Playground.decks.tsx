import '@valence/ui';

interface Props {
  value?: number;
  max?: number;
  readonly?: boolean;
  children?: string;
}

export default function Playground({ value, max, readonly, children }: Props) {
  return (
    <vl-rating value={value} max={max} readonly={readonly}>
      {children}
    </vl-rating>
  );
}
