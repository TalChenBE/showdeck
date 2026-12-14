import { Persona, type PersonaProps } from '@valence/ui';

export default function Playground(props: Partial<PersonaProps>) {
  return <Persona {...props} name={props.name ?? 'Linus Pauling'} />;
}
