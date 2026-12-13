import '@spark/ui';

export default function render(mount: HTMLElement) {
  const counter = document.createElement('spark-counter');
  counter.value = 2;
  counter.max = 8;
  counter.textContent = 'Guests';
  mount.append(counter);
}
