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

<img src="docs/popup-en.png" width="300" alt="Settings with study mode, study time, breaks, blocked sites and language">

## Install

1. Download this repository with **Code > Download ZIP** and unzip it.
2. Open `opera://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the unzipped folder.
4. On the page that opens, choose **Deutsch** or **English**.
5. Click the poodle icon, set your study time and breaks, and turn on **Study mode**.

![Choosing the language after installing](docs/welcome-en.png)

You can change the language later in the extension's popup. Drag the poodle to move it.

## Studying and breaks

Set study time, break and rounds in the settings. The default is 4 rounds of 25 minutes studying
and 5 minutes break. With one round there is no break.

![The poodle sleeps during the break and the timer turns orange](docs/break.png)

- **While you study**, the poodle closes blocked sites. The laptop shows the time left in green.
- **During a break**, it sleeps and every site is allowed. The time left is orange.
- **At every change**, you get a sound and a notification, and the poodle looks at you.
- **After a break**, you have about 5 seconds before it closes a blocked page that is still open.

## No cheating

Turn off study mode during study time and you have to wait 30 seconds, then confirm.
The poodle shakes its head meanwhile. The request expires after another minute.
Until the last round is over, you can add blocked sites but not remove them.
During a break you can turn study mode off right away.

<img src="docs/stop-en.png" width="300" alt="Confirmation with a countdown before turning off">

## Barking

Close Opera during study time and the poodle barks. Opera usually closes too fast for the sound,
so it barks the next time you start Opera. It does not bark during a break.
The timer always continues with the time that was left.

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
The extension generates the signal chimes itself.

## License

Code and drawings are under the [MIT License](LICENSE). The bark has its own license, see [Sound](#sound).
