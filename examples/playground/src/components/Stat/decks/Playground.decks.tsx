import { Stat, type StatProps } from '@valence/ui';

export default function Playground(props: Partial<StatProps>) {
  return (
    <div style={{ inlineSize: '16rem' }}>
      <Stat {...props} label={props.label ?? 'Uptime'} value={props.value ?? '99.98%'} />
    </div>
  );
}
