import { PricingCard } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '20rem' }}>
      <PricingCard
        plan="Team"
        price="$12"
        period="per seat / month"
        description="For teams that ship together."
        features={['Unlimited projects', 'Shared design tokens', 'Priority support']}
        featured
        cta="Start free trial"
      />
    </div>
  );
}
