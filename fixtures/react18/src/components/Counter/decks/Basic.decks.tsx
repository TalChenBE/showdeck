import type { ExampleMeta } from 'showdeck';
import { Counter } from '../Counter';

export const meta = { title: 'Basic', description: 'Starts at zero.' } satisfies ExampleMeta;

export default function Basic() {
  return <Counter />;
}
