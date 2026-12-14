import { Badge } from '../../atoms/Badge/Badge';
import { Button } from '../../atoms/Button/Button';
import { Icon } from '../../atoms/Icon/Icon';
import './PricingCard.css';

export interface PricingCardProps {
  plan: string;
  /** Formatted: "$12", "Free". */
  price: string;
  /** Shown after the price: "per seat / month". */
  period?: string;
  /** One line under the plan name. */
  description?: string;
  features: string[];
  /** The plan to steer people to: a stronger border and a "Most popular" badge. */
  featured?: boolean;
  cta?: string;
  onSelect?: () => void;
}

/** Badge + price + Icon list + Button: one plan, side by side with the others. */
export function PricingCard({
  plan,
  price,
  period,
  description,
  features,
  featured = false,
  cta = 'Choose plan',
  onSelect,
}: PricingCardProps) {
  const id = `plan-${plan.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      className={`vl-pricing${featured ? ' vl-pricing--featured' : ''}`}
      aria-labelledby={id}
    >
      <div className="vl-pricing__head">
        <h3 id={id} className="vl-pricing__plan">
          {plan}
        </h3>
        {featured && (
          <Badge tone="brand" solid>
            Most popular
          </Badge>
        )}
      </div>
      {description && <p className="vl-pricing__description">{description}</p>}
      <p className="vl-pricing__price">
        <span className="vl-pricing__amount">{price}</span>
        {period && <span className="vl-pricing__period">{period}</span>}
      </p>
      <Button variant={featured ? 'primary' : 'secondary'} block onClick={onSelect}>
        {cta}
      </Button>
      <ul className="vl-pricing__features">
        {features.map((feature) => (
          <li key={feature}>
            <Icon name="check" size={18} />
            {feature}
          </li>
        ))}
      </ul>
    </section>
  );
}
