import { PricingCard } from '@valence/ui';

export default function Plans() {
  return (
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
  );
}
