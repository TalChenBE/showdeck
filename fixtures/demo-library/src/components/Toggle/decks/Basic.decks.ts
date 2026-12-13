export default function render(mount: HTMLElement) {
  const toggle = document.createElement('demo-toggle');
  toggle.checked = true;
  toggle.textContent = 'Email notifications';
  mount.append(toggle);
  return () => {
    toggle.remove();
  };
}
