import { Header } from '@valence/ui';

export default function SignedOut() {
  return (
    <Header
      links={[
        { label: 'Product', href: '#product' },
        { label: 'Pricing', href: '#pricing', current: true },
        { label: 'Docs', href: '#docs' },
      ]}
    />
  );
}
