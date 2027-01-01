import type { Episode } from '../lib/studio.ts';

const VALENCE = process.env.VALENCE_URL ?? 'http://localhost:5300';

export const getStarted: Episode = {
  slug: '01-get-started',
  title: '1. Get started',
  summary: 'Add Showdeck to a React project and get a live docs site running.',
  chapters: ['The goal', 'Install', 'Look around', 'Change it', 'Handy tools', 'Your turn'],
  port: 5173,
  files: {},
  ready: false,
  async script(s) {
    await s.card(`<div class="kicker">Showdeck guides · Part 1</div><h1>Get started</h1>
      <p>From an empty terminal to a live docs site</p>`);
    await s.chapter('The goal');
    await s.say(
      'Welcome to the Showdeck guides. In this video, we add Showdeck to a project and get a live docs site running.',
    );

    await s.say(
      "Here's where we're heading. This is a docs site made with Showdeck, for a demo design system. Every component has its own page.",
      async (cue) => {
        await s.open(`${VALENCE}/`);
        await s.mode('browser');
        await cue(1);
        await s.scrollTo(s.site().locator('h2').first(), 2200);
        await cue(2);
        await s.open(`${VALENCE}/valence/button`);
      },
    );
    await s.say(
      'You get live previews, the exact code to copy, and controls to play with.',
      async () => {
        await s.scrollTo(s.heading('Variants'), 1600, 80);
        await s.wait(900);
        await s.scrollTo(s.heading('Playground'), 1800, 80);
      },
    );

    await s.say(
      'The idea is simple. You write a small example file. We call it a deck. Showdeck finds it, runs it, and turns it into a page.',
      async (cue) => {
        await s.card(`<h2>How it works</h2><div class="row">
          <div class="box step"><code>Button.tsx</code><small>your component</small></div>
          <div class="arrow step">+</div>
          <div class="box step"><code>Variants.decks.tsx</code><small>an example: a deck</small></div>
          <div class="arrow step">→</div>
          <div class="box step">A docs page<small>preview, code, controls, API</small></div></div>`);
        await s.step(1);
        await cue(1);
        await s.step(3);
        await cue(3);
        await s.step(5);
      },
    );

    await s.chapter('Install');
    await s.say(
      "Let's install it. You need Node 22.12 or newer, and a project with a `package.json`. Ours is called `acme-ui`, and it uses React.",
      async (cue) => {
        await s.mode('code', 'terminal');
        await cue(1);
        await s.run('node --version');
        await cue(2);
        await s.run('ls');
      },
    );
    await s.say('Run `npm create showdeck`. If npm asks to install the tool first, press Y.', () =>
      s.run('npm create showdeck'),
    );
    await s.say(
      'It found React. It wrote a config file, a sample component called Hello, and three scripts. It never overwrites a file you already have.',
    );
    await s.say('Next, install the packages. This takes a few seconds.', () =>
      s.run('npm install'),
    );
    await s.say('Now start the docs site, with `npm run docs:dev`.', () =>
      s.run('npm run docs:dev', /Network/),
    );
    await s.say("It prints an address. Let's open it in the browser.", async (cue) => {
      await cue(1);
      await s.open('/');
      await s.mode('split');
    });
    await s.say("That's it. Your docs site is running, and it already has one page.", async () => {
      await s.click(s.link('Hello'));
    });

    await s.chapter('Look around');
    await s.say(
      "Let's look around the Hello page. At the top, a live preview. This is the real component, running.",
      async (cue) => {
        await s.hideCursor();
        await s.mode('browser');
        await cue(1);
        await s.ring(s.site().locator('iframe').first());
      },
    );
    await s.say(
      'Below it, a playground. Change a value, and the component changes with it.',
      async (cue) => {
        await s.ring();
        await s.scrollTo(s.heading('Basic'), 1200, 90);
        await cue(1);
        const name = s.site().getByLabel('Name');
        await s.click(name);
        await s.press('ControlOrMeta+a');
        await s.keys('Showdeck');
        await s.click(s.site().getByLabel('Loud'));
      },
    );
    await s.say('The code below is always up to date, ready to copy.', async () => {
      await s.ring(s.site().getByText('<Hello', { exact: false }).first());
    });
    await s.say(
      'And at the bottom, the API table. Showdeck reads it from your TypeScript types, so you never write it by hand.',
      async () => {
        await s.ring();
        await s.scrollTo(s.site().locator('table').first(), 1300, 200);
        await s.hideCursor();
        await s.ring(s.site().locator('table').first());
      },
    );

    await s.chapter('Change it');
    await s.say(
      "Now let's change something. This is the Hello component, a normal React component.",
      async () => {
        await s.edit('src/components/Hello/Hello.tsx');
        await s.scrollTo(0, 300);
        await s.mode('split', 'editor');
      },
    );
    await s.say('Change Hello to Welcome, save, and watch the page. It updates right away.', () =>
      s.replace('Hello, {name}!', 'Welcome, {name}!', 1100),
    );
    await s.say(
      "And this is the deck, the example file behind that preview. It's plain React too. There is no special format to learn.",
      async () => {
        await s.edit('src/components/Hello/decks/Basic.decks.tsx');
        await s.focus('export default', '}');
      },
    );
    await s.say(
      'The setup lives in one file, `showdeck.config.ts`. The title of the site. The plugin for React. And the folder with your components.',
      async (cue) => {
        await s.edit('showdeck.config.ts');
        await cue(1);
        await s.focus("title: '");
        await cue(2);
        await s.focus('plugins:');
        await cue(3);
        await s.focus('content:');
      },
    );

    await s.chapter('Handy tools');
    await s.say(
      'Three handy tools before we finish. Search finds any component or heading.',
      async (cue) => {
        await s.mode('browser');
        await cue(1);
        await s.click(
          s
            .site()
            .getByRole('button', { name: /search/i })
            .first(),
        );
        await s.keys('hello');
        await s.wait(700);
      },
    );
    await s.say('The moon switches to dark mode.', async () => {
      await s.press('Escape');
      await s.click(s.site().getByRole('button', { name: /dark theme/ }));
      await s.wait(900);
    });
    await s.say(
      "And Dev mode shows one example on its own. It's a quiet place to build a component.",
      async () => {
        await s.click(s.link('Dev mode'));
      },
    );

    await s.chapter('Your turn');
    await s.say(
      "Let's recap. You added Showdeck with one command. You started the site, and you changed a component live.",
      async (cue) => {
        await s.card(`<h2>What you learned</h2><ul>
          <li class="step">Add Showdeck: <code>npm create showdeck</code></li>
          <li class="step">Start the site: <code>npm run docs:dev</code></li>
          <li class="step">Edit a file, and the page follows</li></ul>
          <div class="task step">Your turn: change the title in <code>showdeck.config.ts</code></div>`);
        await cue(1);
        await s.step(1);
        await cue(2);
        await s.step(3);
      },
    );
    await s.say(
      'Now your turn: change the title in `showdeck.config.ts`, and see what happens. In the next video, we write our first deck, for our own button. See you there!',
      async (cue) => {
        await s.step(4);
        await cue(2);
      },
    );
  },
};
