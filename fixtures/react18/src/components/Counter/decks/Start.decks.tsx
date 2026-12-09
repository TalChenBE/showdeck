import type { ExampleMeta } from 'showdeck';
import { Counter } from '../Counter';

export const meta = { title: 'Custom start' } satisfies ExampleMeta;

export default function Start() {
  return <Counter start={10} />;
}
