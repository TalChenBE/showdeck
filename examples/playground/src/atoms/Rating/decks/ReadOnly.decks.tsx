import '@valence/ui';

export default function ReadOnly() {
  return (
    <vl-rating value={4} max={5} readonly>
      4.0 · 128 reviews
    </vl-rating>
  );
}
