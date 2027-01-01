# Video guides

Short videos that teach Showdeck. Each one is a script in [`episodes/`](episodes): the studio plays
it against a real project, records the screen, speaks the lines and writes the captions. Change a
line, render again, and the video is up to date.

| Episode                                                           | You learn                                            |
| ----------------------------------------------------------------- | ---------------------------------------------------- |
| [1. Get started](episodes/01-get-started.ts)                      | Add Showdeck to a project, run the site, look around |
| [2. Write your first deck](episodes/02-first-deck.ts)             | Show your own component, name and order its examples |
| [3. Playground and docs page](episodes/03-playground-and-docs.ts) | Add controls, write a page in MDX                    |

## How the episodes teach

Learned from Storybook's [intro tutorial](https://storybook.js.org/tutorials/intro-to-storybook/):

- **One project for the whole series.** Everything happens in `acme-ui`, with one button.
- **One idea per step, and its result right away.** Save a file, see the page change.
- **Simple first.** Run it, then one component, then its states, then the docs around it.
- **Every video ends with a recap and a task**, so the viewer builds something.

Videos are 2 to 4 minutes; 10 is the limit.

## Render

You need Node 22.18+, ffmpeg, Python 3 and the fonts Inter and JetBrains Mono.

```sh
cd videos
npm install && npx playwright install chromium
pip install "sherpa-onnx<1.13" soundfile

# The voice: Kokoro 82M (Apache 2.0), about 320 MB
curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-en-v0_19.tar.bz2
tar xjf kokoro-en-v0_19.tar.bz2 -C ~

# Episode 1 also shows the demo design system. In another terminal, from the repo root:
pnpm play --port 5300
```

```sh
export KOKORO_DIR=~/kokoro-en-v0_19
REHEARSE=1 node render.ts 02   # plays the script fast, without a video: finds mistakes
node render.ts 02              # the real take
```

Ports 5173 to 5175 must be free. Each episode gives an `.mp4` (1080p, with captions in the picture),
an `.srt` and a `.txt` with the title, description and chapters for YouTube, in `videos/.tmp`
(`VIDEOS_OUT` changes that). Videos are not committed.

## Add an episode

Copy a script, give it its own `port`, and add it to [`episodes/index.ts`](episodes/index.ts).
`s.say(text, action)` speaks while the action runs; `await cue(n)` in the action waits for the n-th
sentence. The rest of the vocabulary is in [`lib/studio.ts`](lib/studio.ts).
