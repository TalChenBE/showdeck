export default function render(mount: HTMLElement) {
  const el = document.createElement('hello-greeting');
  el.setAttribute('name', 'TypeScript');
  mount.append(el);
  return () => {
    el.remove();
  };
}
