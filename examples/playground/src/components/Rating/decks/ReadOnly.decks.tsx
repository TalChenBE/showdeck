import '@acme/ui';

export default function ReadOnly() {
  return (
    <acme-rating value={3} readonly>
      Average of 128 reviews
    </acme-rating>
  );
}
