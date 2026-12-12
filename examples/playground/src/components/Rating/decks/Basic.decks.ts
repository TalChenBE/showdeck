import '@acme/ui';

export default function render(mount: HTMLElement) {
  const rating = document.createElement('acme-rating');
  rating.value = 4;
  rating.textContent = '4 out of 5';
  mount.append(rating);
}
