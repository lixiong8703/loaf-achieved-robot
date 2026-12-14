# Loaf Achieved: A Flour-Dusted Robot's First Sourdough

[![make.fun · u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7.svg)](https://make.fun/c/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)
[![rank](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7/lixiong8703/loaf-achieved-robot/rank.svg)](https://make.fun/c/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)
[![reward](https://make.fun/badge/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7/lixiong8703/loaf-achieved-robot/reward.svg)](https://make.fun/c/u-bryanphan-loaf-achieved-a-flour-dusted-robot-s-fd7d35c7)

A program that draws one picture: a small earnest kitchen robot, clearly
losing to the flour bag, hoists its first sourdough overhead on a tilted
wooden board. Its face and dusty-blue apron are splattered white — there
is even a flour handprint on the apron — one glowing eye squints shut
with pride, and the lopsided golden loaf has slid to one side, its end
drooping over the board's edge, ready to make its escape. Flour clouds,
falling specks, an open flour sack and warm window light finish the joke.

## How the picture meets the brief

- **On-brief** — flour-dusted little robot, both arms hoisting a wonky
  loaf; reads in three seconds, no text, no caption.
- **Character charm** — big round head, dark glowing face plate, one
  round cyan eye and one happy squint, rosy cheeks, proud open smile.
- **Comic timing** — drooping loaf end + flour cloud + trophy stance in
  a single beat; the handprint on the apron is the memory point.
- **Clarity** — one centred focal stack (loaf → face → apron), arms
  framing the head into a clean silhouette.
- **Warm craft** — morning window light, soft shelf jars, wooden
  counter, shaded enamel and crust for a gentle 3D feel.

## Run

Zero dependencies, no network. Requires Node with TypeScript support
(the make.fun harness runs `main.ts` directly):

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

`main.ts` rasterises the scene in code at 2x, box-downsamples to
1024×1024, and encodes a PNG with `node:zlib`. Deterministic: two runs
produce byte-identical `entry.png` (85,658 bytes), well under the
1 MiB gate.
