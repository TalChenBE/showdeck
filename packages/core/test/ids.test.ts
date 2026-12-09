import { describe, expect, it } from 'vitest';
import {
  componentDirOfDeck,
  componentDirOfDocs,
  componentIdFromDir,
  deckIdFromFile,
  isDeckFile,
  isDocsFile,
  kindFromFile,
  deckSuffixOf,
  metaSidecarFor,
  titleFromName,
  toKebab,
  variantKey,
} from '../src/index.ts';
import { kinds } from './plugins.ts';

describe('toKebab', () => {
  it.each([
    ['DatePicker', 'date-picker'],
    ['datePicker', 'date-picker'],
    ['date_picker', 'date-picker'],
    ['date picker', 'date-picker'],
    ['HTMLParser', 'html-parser'],
    ['myXMLThing', 'my-xml-thing'],
    ['Button2', 'button2'],
    ['Button', 'button'],
    ['already-kebab', 'already-kebab'],
    ['--Weird__Name--', 'weird-name'],
  ])('%s → %s', (input, expected) => {
    expect(toKebab(input)).toBe(expected);
  });
});

describe('deck files', () => {
  it.each([
    ['Basic.decks.html', 'html'],
    ['Basic.decks.tsx', 'react'],
    ['Basic.decks.ts', 'dom'],
    ['src/x/decks/Range.decks.html', 'html'],
  ])('%s is a %s deck', (file, kind) => {
    expect(isDeckFile(file)).toBe(true);
    expect(kindFromFile(file, kinds)?.kind).toBe(kind);
  });

  it.each([
    '_fixtures.ts',
    'Playground.meta.ts',
    'Basic.decks.d.ts',
    'Basic.deck.tsx',
    'Basic.decks.html.bak',
    'decks.ts',
    'Button.tsx',
  ])('%s is not a deck', (file) => {
    expect(isDeckFile(file)).toBe(false);
    expect(kindFromFile(file, kinds)).toBeUndefined();
  });

  it('knows a deck file no plugin handles', () => {
    expect(isDeckFile('Basic.decks.vue')).toBe(true);
    expect(deckSuffixOf('a/Basic.decks.vue')).toBe('.decks.vue');
    expect(kindFromFile('Basic.decks.vue', kinds)).toBeUndefined();
  });

  it('derives deck ids from file names', () => {
    expect(deckIdFromFile('decks/Basic.decks.html')).toBe('basic');
    expect(deckIdFromFile('decks/WithIcon.decks.tsx')).toBe('with-icon');
    expect(() => deckIdFromFile('Button.tsx')).toThrow(/Not a deck file/);
  });

  it('finds the sidecar meta file of a deck', () => {
    expect(metaSidecarFor('a/decks/Range.decks.html')).toBe('a/decks/Range.meta.ts');
    expect(metaSidecarFor('a/Card.decks.svelte')).toBe('a/Card.meta.ts');
  });

  it('recognizes docs files', () => {
    expect(isDocsFile('DatePicker.docs.mdx')).toBe(true);
    expect(isDocsFile('DatePicker.mdx')).toBe(false);
  });
});

describe('component folders and ids', () => {
  it('uses the parent of a decks/ folder', () => {
    expect(componentDirOfDeck('src/components/DatePicker/decks/Basic.decks.html')).toBe(
      'src/components/DatePicker',
    );
  });

  it('uses the deck folder when it is not named decks', () => {
    expect(componentDirOfDeck('src/components/DatePicker/Basic.decks.html')).toBe(
      'src/components/DatePicker',
    );
    expect(componentDirOfDeck('src/components/DatePicker/examples/Basic.decks.html')).toBe(
      'src/components/DatePicker/examples',
    );
  });

  it('normalizes Windows paths', () => {
    expect(componentDirOfDeck('src\\components\\DatePicker\\decks\\Basic.decks.html')).toBe(
      'src/components/DatePicker',
    );
  });

  it('uses the docs file folder', () => {
    expect(componentDirOfDocs('src/components/DatePicker/DatePicker.docs.mdx')).toBe(
      'src/components/DatePicker',
    );
  });

  it('kebab-cases the folder name', () => {
    expect(componentIdFromDir('src/components/DatePicker')).toBe('date-picker');
    expect(componentIdFromDir('src/components/date_picker/')).toBe('date-picker');
  });

  it('builds titles and keys', () => {
    expect(titleFromName('DatePicker')).toBe('Date Picker');
    expect(titleFromName('date-input')).toBe('Date Input');
    expect(variantKey('ds', 'button', 'basic', 'react')).toBe('ds/button/basic:react');
  });
});
