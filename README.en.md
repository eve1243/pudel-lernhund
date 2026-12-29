# Study Poodle

[Deutsch](README.md) | **English**

A brown toy poodle sits on the page with its laptop and studies with you.
Open a blocked site in study mode and it closes the tab. For Opera and Opera GX.

![The poodle reaches for the tab, shakes its head and goes back to typing](docs/demo.gif)

## What it looks like

| It types while the timer runs | It reaches for the tab |
| --- | --- |
| ![The poodle typing on its laptop](docs/typing.png) | ![The paw reaching the top edge](docs/reach.png) |
| **It shakes its head** | **It barks if you stop too early** |
| ![The poodle looking at you](docs/headshake.png) | ![The poodle barking, the laptop says WOOF!](docs/bark-en.png) |

<img src="docs/popup-en.png" width="300" alt="Settings with study mode, study time, blocked sites and language">

## Install

1. Download this repository with **Code > Download ZIP** and unzip it.
2. Open `opera://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the unzipped folder.
4. On the page that opens, choose **Deutsch** or **English**.
5. Click the poodle icon, set your study time and turn on **Study mode**.

![Choosing the language after installing](docs/welcome-en.png)

You can change the language later in the extension's popup. Drag the poodle to move it.

## Timer and barking

The laptop shows the time left. Close Opera before it runs out and the poodle barks.
Opera usually closes too fast for the sound, so it barks the next time you start Opera.
The timer then continues with the time that was left.

## Limits

- The paw stops at the top edge of the page, because extensions cannot draw over the tab bar.
- The tab's position is an estimate, because browsers do not reveal it.
- The poodle does not appear on internal pages such as the start page.

## Structure

```text
manifest.json     entry point for Opera
src/background.js closing tabs, timer, barking
src/rules.js      rules for blocked sites and timer
src/dog/          drawing, animation and behavior of the poodle
src/i18n.js       German and English texts
src/pages/        settings, language choice, notice page, sound
assets/           icons and bark
tests/            tests (npm test, needs only Node.js)
_locales/         name in the extension list
docs/             images for this README
```

## Sound

`assets/sounds/bellen.ogg`: ["Barking of a dog"](https://commons.wikimedia.org/wiki/File:Barking_of_a_dog.ogg) by Amada44,
licensed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), file unchanged.
