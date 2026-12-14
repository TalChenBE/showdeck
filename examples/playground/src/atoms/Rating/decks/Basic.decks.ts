import '@valence/ui';

export default function render(mount: HTMLElement) {
  const rating = document.createElement('vl-rating');
  rating.value = 4;
  rating.max = 5;
  rating.textContent = 'How was your order?';
  rating.addEventListener('change', (event) => {
    console.log('Rated', (event as CustomEvent<{ value: number }>).detail.value);
  });
  mount.append(rating);
}
