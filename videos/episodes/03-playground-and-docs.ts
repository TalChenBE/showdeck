import type { Episode } from '../lib/studio.ts';
import { buttonCss, buttonTsx, meta, sizesDeck, variantsDeck } from './button.ts';

const BUTTON = 'src/components/Button';

const playgroundDeck = `import { Button, type ButtonProps } from '../Button';

export default function Playground(props: ButtonProps) {
  return <Button {...props} />;
}
`;

const controls = `  Sizes: { title: 'Sizes', order: 2 },
  Playground: {
    title: 'Playground',
    order: 3,
    controls: {
      children: {
        type: 'text',
        default: 'Save changes',
        label: 'Text',
      },
      variant: {
        type: 'select',
        options: ['primary', 'secondary', 'danger'],
        default: 'primary',
      },
      disabled: { type: 'boolean', default: false },
    },
  },
`;

const frontmatter = `---
title: Button
category: Actions
status: stable
summary: A button that starts an action.
---
`;
const hero = `${frontmatter}
<Hero id="variants" />

## When to use

Use a button for an action.
To go somewhere, use a link.
`;
const fullPage = `${hero}
<Example id="sizes" />

<Playground id="playground" />

<PropsTable />
`;

export const playground: Episode = {
  slug: '03-playground-and-docs',
  title: '3. Playground and docs page',
  summary: 'Turn an example into a playground with controls, then write a docs page in MDX.',
  chapters: ['The goal', 'Playground', 'Play with it', 'Docs page', 'Blocks', 'Your turn'],
  port: 5175,
  files: {
    [`${BUTTON}/Button.tsx`]: buttonTsx,
    [`${BUTTON}/Button.css`]: buttonCss,
    [`${BUTTON}/decks/Variants.decks.tsx`]: variantsDeck,
    [`${BUTTON}/decks/Sizes.decks.tsx`]: sizesDeck,
    [`${BUTTON}/decks/decks.meta.ts`]: meta,
  },
  ready: true,
  async script(s) {
    await s.card(`<div class="kicker">Showdeck guides · Part 3</div><h1>Playground and docs page</h1>
      <p>Let people try your component, and tell them how to use it</p>`);
    await s.chapter('The goal');
    await s.say(
      'Welcome back. In this video, we do two things. We add a playground, so people can try our button. And we write a docs page, to explain when to use it.',
    );
    await s.say(
      'This is where we stopped. Our button has two decks, and Showdeck made the page for us.',
      async () => {
        await s.open('/acme-ui/button');
        await s.mode('browser');
        await s.wait(1200);
        await s.scrollTo(s.site().locator('table').first(), 2200, 300);
      },
    );

    await s.chapter('Playground');
    await s.say(
      "A playground starts as a deck, like any other. This one takes props, and passes them to the button. That's all.",
      async () => {
        await s.edit(`${BUTTON}/decks/Playground.decks.tsx`);
        await s.mode('code', 'editor');
        await s.type(playgroundDeck, 5000);
      },
    );
    await s.say(
      'The controls go in `decks.meta.ts`. Under Playground, we add one control for each prop we want people to change.',
      async (cue) => {
        await s.edit(`${BUTTON}/decks/decks.meta.ts`);
        await cue(1);
        await s.replace("  Sizes: { title: 'Sizes', order: 2 },\n", controls, 8500);
      },
    );
    await s.say(
      'A text field for the label. A select for the variant, with its options. And a checkbox for disabled. Each one has a default.',
      async (cue) => {
        await s.focus('children: {', '},');
        await cue(1);
        await s.focus('variant: {', '},');
        await cue(2);
        await s.focus('disabled:');
        await cue(3);
        await s.focus();
      },
    );

    await s.chapter('Play with it');
    await s.say(
      "To try it, open the deck in Dev mode. Here's our example, with the controls under it.",
      async (cue) => {
        await s.open('/dev/acme-ui/button/playground');
        await s.mode('browser');
        await cue(1);
        await s.ring(s.site().locator('iframe').first());
      },
    );
    await s.say(
      'Change the text. Pick another variant. Tick disabled. The button follows every time.',
      async (cue) => {
        await s.ring();
        const text = s.site().getByLabel('Text', { exact: true });
        await s.click(text);
        await s.press('ControlOrMeta+a');
        await s.keys('Delete');
        await cue(1);
        await s.choose(s.site().getByRole('combobox', { name: 'Variant' }), 'danger');
        await cue(2);
        await s.click(s.site().getByLabel('Disabled'));
      },
    );
    await s.say(
      'Untick it, and click the button. The events panel tells you what the component fired.',
      async (cue) => {
        await s.click(s.site().getByLabel('Disabled'));
        await s.click(s.preview('playground').getByRole('button'));
        await cue(1);
        const event = s.site().getByText('onClick').last();
        await s.scrollTo(event, 700, 480);
        await s.ring(event);
      },
    );

    await s.chapter('Docs page');
    await s.say(
      "So far, Showdeck wrote the page. Now let's write our own. Next to the component, add `Button.docs.mdx`. MDX is Markdown that can also show components.",
      async (cue) => {
        await s.hideCursor();
        await s.open('/acme-ui/button');
        await cue(1);
        await s.edit(`${BUTTON}/Button.docs.mdx`);
        await s.mode('split', 'editor');
      },
    );
    await s.say(
      'It starts with a few facts about the page: a title, a category, a status, and a short summary.',
      () => s.type(frontmatter, 5200),
    );
    await s.say('Look at the page. The summary and the status badge are there.', async (cue) => {
      await cue(1);
      await s.ring(s.site().getByText('A button that starts an action.').first());
    });

    await s.chapter('Blocks');
    await s.say(
      'Now the content. Hero shows one of our decks, big, at the top. Then we write normal text: when should someone use this button?',
      async (cue) => {
        await s.ring();
        await cue(1);
        await s.type(hero, 7500);
      },
    );
    await s.say(
      'Next, three blocks. Example shows a deck with its code. Playground shows a deck with its controls. And PropsTable shows the API.',
      async () => {
        await s.type(fullPage, 7500);
      },
    );
    await s.say(
      "The id is the name of the deck, in small letters. That's how the page and your examples connect.",
      () => s.focus('<Example', '<Playground'),
    );
    await s.say(
      "Let's see the result. The hero, our advice, the sizes with their code, the playground, and the API. This is a real docs page, and every example on it is alive.",
      async (cue) => {
        await s.focus();
        await s.mode('browser');
        await cue(1);
        await s.scrollTo(s.heading('Sizes'), 2200, 90);
        await s.wait(700);
        await s.scrollTo(s.heading('Playground'), 2200, 90);
        await cue(2);
        await s.choose(s.site().getByRole('combobox', { name: 'Variant' }), 'secondary');
        await s.scrollTo(s.site().locator('table').first(), 1600, 250);
      },
    );

    await s.chapter('Your turn');
    await s.say(
      "Let's recap. A playground is a deck with controls. A docs page is an MDX file next to your component. And blocks bring your decks into the page.",
      async (cue) => {
        await s.card(`<h2>What you learned</h2><ul>
          <li class="step">A playground is a deck with <code>controls</code></li>
          <li class="step">A docs page is <code>Button.docs.mdx</code></li>
          <li class="step">Blocks like <code>&lt;Example /&gt;</code> show your decks</li></ul>
          <div class="task step">Your turn: add a control for <code>size</code></div>`);
        await cue(1);
        await s.step(1);
        await cue(2);
        await s.step(2);
        await cue(3);
        await s.step(3);
      },
    );
    await s.say(
      'Your turn: add a control for the size of the button. Now you can document a whole component, so try it with one of your own. Thanks for watching!',
      () => s.step(4),
    );
  },
};
