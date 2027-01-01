import type { Episode } from '../lib/studio.ts';
import { buttonCss, buttonTsx, meta, sizesDeck, variantsDeck } from './button.ts';

const BUTTON = 'src/components/Button';

export const firstDeck: Episode = {
  slug: '02-first-deck',
  title: '2. Write your first deck',
  summary: 'Show your own component: write two example files, then name and order them.',
  chapters: [
    'The component',
    'First deck',
    'More decks',
    'Describe it',
    'Live editing',
    'Your turn',
  ],
  port: 5174,
  files: { [`${BUTTON}/Button.tsx`]: buttonTsx, [`${BUTTON}/Button.css`]: buttonCss },
  ready: true,
  async script(s) {
    await s.card(`<div class="kicker">Showdeck guides · Part 2</div><h1>Write your first deck</h1>
      <p>Give your own component a page</p>`);
    await s.chapter('The component');
    await s.say(
      'Welcome back. In this video, we take our own button and give it a page, by writing our first deck.',
    );
    await s.say(
      'First, one idea. A component can look different ways. A button can be primary, or small, or disabled. Each deck shows one of those ideas.',
      async (cue) => {
        await s.card(`<h2>One component, many decks</h2><div class="row">
          <div class="box step"><code>Button</code><small>the component</small></div>
          <div class="arrow step">→</div>
          <div style="display:grid;gap:22px">
            <div class="box step" style="padding:24px"><code>Variants</code><small>which one to use</small></div>
            <div class="box step" style="padding:24px"><code>Sizes</code><small>how big it can be</small></div>
          </div></div>`);
        await cue(1);
        await s.step(1);
        await cue(3);
        await s.step(4);
      },
    );
    await s.say(
      "Here's our button. It's a component you could already have in your project. It has a variant, a size, and a few more props.",
      async (cue) => {
        await s.edit(`${BUTTON}/Button.tsx`);
        await s.mode('code', 'editor');
        await cue(2);
        await s.focus('/** How much', 'size?');
      },
    );
    await s.say('The comments matter. Showdeck will show them in the docs.', () =>
      s.focus('/** How much'),
    );

    await s.chapter('First deck');
    await s.say(
      'Next to the component, make a folder called decks. Inside it, a new file: `Variants.decks.tsx`. The ending, dot decks, is how Showdeck finds it.',
      async (cue) => {
        await cue(1);
        await s.edit(`${BUTTON}/decks/Variants.decks.tsx`);
      },
    );
    await s.say(
      'Import the button, and export a component that uses it. Write it the way your users would: a main button, a secondary one, and a dangerous one.',
      () => s.type(variantsDeck, 10_500),
    );
    await s.say(
      'Save, and look at the site. Button is in the menu. We did not register it anywhere.',
      async (cue) => {
        await s.open('/acme-ui/hello');
        await s.mode('split');
        await cue(1);
        await s.click(s.link('Button'));
      },
    );
    await s.say(
      "Here's the page. A live preview, and under it the code. It's your file, exactly as you wrote it, so what people copy always works.",
      async (cue) => {
        await s.hideCursor();
        await s.mode('browser');
        await cue(1);
        await s.ring(s.site().locator('iframe').first());
        await cue(2);
        await s.ring(s.site().locator('pre').first());
      },
    );
    await s.say('And here are the props, with the comments we saw in the code.', async () => {
      await s.ring();
      await s.scrollTo(s.site().locator('table').first(), 1200, 200);
      await s.ring(s.site().locator('table').first());
    });

    await s.chapter('More decks');
    await s.say(
      "Let's add a second deck, for the sizes. Same idea: small, medium and large.",
      async () => {
        await s.edit(`${BUTTON}/decks/Sizes.decks.tsx`);
        await s.scrollTo(0, 300);
        await s.mode('split', 'editor');
        await s.type(sizesDeck, 5500);
      },
    );
    await s.say(
      'It shows up right away. But look: Sizes comes first. Decks are in alphabetical order, and we want Variants on top.',
      async (cue) => {
        await cue(1);
        await s.ring(s.heading('Sizes'));
      },
    );

    await s.chapter('Describe it');
    await s.say(
      'For that, add one more file to the folder: `decks.meta.ts`. It holds the titles, the descriptions and the order, so your examples stay clean.',
      async () => {
        await s.edit(`${BUTTON}/decks/decks.meta.ts`);
        await s.mode('split', 'editor');
        await s.type(meta, 9500);
      },
    );
    await s.say(
      'Each name matches a deck. Variants gets a description and order one. Sizes is number two. The star sets something for all of them: here, center the example.',
      async (cue) => {
        await s.focus('  Variants: {', 'Sizes:');
        await cue(1);
        await s.focus("title: 'Variants'", 'order: 1');
        await cue(2);
        await s.focus('Sizes:');
        await cue(3);
        await s.focus("'*'");
      },
    );
    await s.say(
      'And there it is: the right order, a description, and centered previews.',
      async () => {
        await s.focus();
        await s.mode('browser');
        await s.ring(s.heading('Variants'));
      },
    );

    await s.chapter('Live editing');
    await s.say(
      'One more thing your readers will like. Press Edit on any example, and change the code in the browser.',
      async (cue) => {
        await s.ring();
        await cue(1);
        await s.click(s.site().getByRole('button', { name: 'Edit' }).first());
        await s.wait(700);
        const word = s.site().locator('.cm-line', { hasText: 'Save changes' });
        await s.click(word);
        await s.press('End');
        for (let i = 0; i < '</Button>'.length; i += 1) await s.press('ArrowLeft');
        await s.keys(' now');
      },
    );
    await s.say(
      'The preview follows. They can share it as a link, and your files never change.',
      async (cue) => {
        await cue(1);
        await s.ring(s.site().getByRole('button', { name: 'Share' }));
      },
    );

    await s.chapter('Your turn');
    await s.say(
      "Let's recap. A deck is an example file. It ends with dot decks, and it gets a page by itself. And `decks.meta.ts` adds titles and order.",
      async (cue) => {
        await s.card(`<h2>What you learned</h2><ul>
          <li class="step">A deck is one example file: <code>Name.decks.tsx</code></li>
          <li class="step">Save it, and the page appears</li>
          <li class="step"><code>decks.meta.ts</code> adds titles and order</li></ul>
          <div class="task step">Your turn: write <code>Disabled.decks.tsx</code></div>`);
        await cue(1);
        await s.step(1);
        await cue(2);
        await s.step(2);
        await cue(3);
        await s.step(3);
      },
    );
    await s.say(
      'Your turn: write a deck that shows a disabled button. In the next video, we add a playground and write a full docs page. See you there!',
      () => s.step(4),
    );
  },
};
