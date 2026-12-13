import { Button } from '../../Button/Button';
import { Card } from '../Card';

export default function Basic() {
  return (
    <Card
      title="Quarterly report"
      elevated
      footer={
        <>
          <Button variant="ghost">Dismiss</Button>
          <Button>Open</Button>
        </>
      }
    >
      <p>Revenue grew 12% compared to last quarter.</p>
    </Card>
  );
}
