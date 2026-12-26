# Video words: read a video that plays without sound

Videos in a chat play without sound. Now the words run along the lower edge of the picture.
The line of words is also the timeline: pull it, and the video goes with the words.

[![A video in a chat with a line of words along its lower edge](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

A video message in a chat starts by itself, silently. To find out what it is about you have to open it, put on headphones or leave the meeting.
And to find one moment in it you guess on a thin line without any marks.

* **Read** while the video plays. The word that is said now is in the middle and white.
* **Pull the words** to the left or to the right. The picture follows, so you look for a word, not for a second.
* **Let go**, and the video goes on from this word.

Before the first word and after the last one the line is not there, only the usual badge with the time.

## Try it

Download [prototype.html](prototype.html) and open it in a browser, on a computer or on a phone. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/video-words.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

The words and their time are prepared in `src/words.ts`. The video, the line and the scrubbing are live.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| Speech to words with time | Telegram already recognises speech on the phone for dictation (`ChatInputDictation`) and makes captions in the story editor |
| The video in the chat | `ChatMessageInteractiveMediaNode` plays it and shows the badge with the time |
| Moving through the video | The player can already be taken to any moment, as in the opened video |

**What is open.** Languages: the recogniser on the phone knows only some of them. A long video has to be recognised in parts, starting from the place where it is watched.
A video with captions drawn into the picture needs a way to hide the line.

## Repository

| Path | What |
|---|---|
| `src/rail.ts` | The line of words: runs with the video, follows the finger |
| `src/clip.ts` | The video that can be taken to any moment |
| `src/words.ts` | What was said, word by word |
| `src/main.ts` | Gestures |
| `src/feed.ts`, `src/screen.ts` | Chat history, title bar, input field |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/glass.ts`, `src/liquid.ts` | The glass of the buttons |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* The clip is put together from three photos, the voice in it is synthetic: Kokoro-82M, Apache 2.0.
* The conversation and the people are made up. The authors of the photos are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
