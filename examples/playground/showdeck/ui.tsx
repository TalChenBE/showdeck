/**
 * The site's UI adapter. It keeps every default component and fills the layout slots: the landing
 * page (`HomePage`) and a footer. This code runs in the site, on the site's own React.
 */
import type { ShowdeckUIAdapter } from 'showdeck';
import { HomePage } from './home/HomePage.tsx';
import './home/home.css';

const ui: ShowdeckUIAdapter = {
  HomePage,
  Footer: ({ base }) => (
    <div className="vlh-footer" data-valence-footer>
      <span>
        Valence is a make-believe design system: the Showdeck playground. Every example runs the
        real code in <code>examples/playground</code>.
      </span>
      <span className="vlh-footer-links">
        <a href={`${base}pages/atomic-design`}>Atomic design</a>
        <a href={`${base}pages/contributing`}>Contributing</a>
      </span>
    </div>
  ),
};

export default ui;
