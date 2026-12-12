import '@acme/ui';

export default function render(mount: HTMLElement) {
  const rating = document.createElement('acme-rating');
  rating.value = 3;
  rating.readonly = true;
  rating.textContent = 'Average of 128 reviews';
  mount.append(rating);
}
