import { Badge, Header, PricingCard } from '@valence/ui';

export default function PricingPage() {
  return (
    <div style={{ minBlockSize: '100vb', background: 'var(--vl-color-bg)' }}>
      <Header
        links={[
          { label: 'Product', href: '#product' },
          { label: 'Pricing', href: '#pricing', current: true },
          { label: 'Docs', href: '#docs' },
        ]}
      />
      <main
        style={{
          display: 'grid',
          gap: 'var(--vl-space-10)',
          maxInlineSize: '64rem',
          margin: '0 auto',
          padding: 'var(--vl-space-12) var(--vl-space-6)',
        }}
      >
        <div
          style={{
            display: 'grid',
            justifyItems: 'center',
            gap: 'var(--vl-space-3)',
            textAlign: 'center',
          }}
        >
          <Badge tone="brand">Pricing</Badge>
          <h1 style={{ margin: 0, fontSize: 'var(--vl-text-4xl)', letterSpacing: '-0.03em' }}>
            One system. Every screen.
          </h1>
          <p style={{ margin: 0, maxInlineSize: '32rem', color: 'var(--vl-color-text-muted)' }}>
            Start free. Upgrade when your team grows. Every plan has every component.
          </p>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
            alignItems: 'start',
            gap: 'var(--vl-space-5)',
          }}
        >
          <PricingCard
            plan="Starter"
            price="Free"
            description="For trying things out."
            features={['3 projects', 'Every component', 'Community support']}
            cta="Get started"
          />
          <PricingCard
            plan="Team"
            price="$12"
            period="per seat / month"
            description="For teams that ship together."
            features={['Unlimited projects', 'Shared design tokens', 'Priority support']}
            featured
            cta="Start free trial"
          />
          <PricingCard
            plan="Enterprise"
            price="Custom"
            description="For many teams and many brands."
            features={['Multi-brand theming', 'SSO and audit log', 'A named contact']}
            cta="Talk to us"
          />
        </div>
      </main>
    </div>
  );
}
