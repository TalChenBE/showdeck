import { Alert } from '@acme/ui';

export default function Basic() {
  return (
    <Alert tone="success" title="Invoice sent">
      We emailed it to the customer.
    </Alert>
  );
}
