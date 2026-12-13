import { useEffect, useRef, useState } from 'react';
import type { DemoToggle } from '../demo-toggle';

export default function Basic() {
  const ref = useRef<DemoToggle>(null);
  const [checked, setChecked] = useState(true);

  useEffect(() => {
    const toggle = ref.current;
    if (!toggle) return;
    const onChange = () => {
      setChecked(toggle.checked);
    };
    toggle.addEventListener('change', onChange);
    return () => {
      toggle.removeEventListener('change', onChange);
    };
  }, []);

  return (
    <demo-toggle ref={ref} checked={checked}>
      Email notifications
    </demo-toggle>
  );
}
