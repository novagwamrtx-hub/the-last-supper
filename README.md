# The Last Supper

[Play the game](https://the-last-supper.gwamrtx.chatgpt.site)

![The finished painting in the game](screenshot.png)

Drag the disciples into their poses in Leonardo's *The Last Supper*, where moving one can change another's gesture. Follow the day through Jerusalem, draw water at the well, set the table and try to wake the three disciples in the garden.

Works with mouse, touch and keyboard. The built game is one file, `index.html`, and runs offline.

## Build

```
npm install
npm run build
```

`npm test` plays through the game in a browser. It needs Playwright's Chromium (`npx playwright install chromium`).

## How it was made

Directed through several rounds with GPT-6.3 Astra in Codex, with creative feedback and review from Claude Opus 5.6. The figures, room and town are built in JavaScript and Three.js, with no imported 3D models. `tools/light.py` is the PyTorch calculation behind the room's indirect light, run on a Colab T4. Gemini 4 Neon mixed 18 CC0 recordings from Freesound with sounds synthesized in Web Audio.

Sound sources are listed in [src/audio/CREDITS.md](src/audio/CREDITS.md).
