# Pudel-Lernhund

**Deutsch** | [English](README.en.md)

Ein brauner Toy-Pudel sitzt mit seinem Laptop auf der Seite und lernt mit dir.
Öffnest du im Lernmodus eine gesperrte Seite, schließt er den Tab. Für Opera und Opera GX.

![Der Pudel streckt die Pfote zum Tab, schüttelt den Kopf und tippt weiter](docs/demo.gif)

## So sieht es aus

| Er tippt, der Timer läuft | Er greift nach dem Tab |
| --- | --- |
| ![Der Pudel tippt auf dem Laptop](docs/typing.png) | ![Die Pfote reicht bis zum oberen Rand](docs/reach.png) |
| **Er schüttelt den Kopf** | **Er bellt, wenn du zu früh aufhörst** |
| ![Der Pudel schaut dich an](docs/headshake.png) | ![Der Pudel bellt, auf dem Laptop steht WUFF!](docs/bark-de.png) |

<img src="docs/popup-de.png" width="300" alt="Einstellungen mit Lernmodus, Lernzeit, Pausen, gesperrten Seiten und Sprache">

## Installieren

1. Dieses Repository über **Code > Download ZIP** herunterladen und entpacken.
2. `opera://extensions` öffnen und den **Entwicklermodus** einschalten.
3. **Entpackte Erweiterung laden** wählen und den entpackten Ordner auswählen.
4. Auf der Seite, die sich öffnet, **Deutsch** oder **English** wählen.
5. Auf das Pudel-Symbol klicken, Lernzeit und Pausen einstellen und den **Lernmodus** einschalten.

![Auswahl der Sprache nach dem Installieren](docs/welcome-de.png)

Die Sprache lässt sich später im Fenster der Erweiterung ändern. Den Pudel kannst du mit der Maus verschieben.

## Lernen und Pausen

Lernzeit, Pause und Runden stellst du in den Einstellungen ein. Voreingestellt sind 4 Runden mit
25 Minuten Lernen und 5 Minuten Pause. Mit einer Runde gibt es keine Pause.

![In der Pause schläft der Pudel, der Timer ist orange](docs/break.png)

- **Beim Lernen** schließt der Pudel gesperrte Seiten. Die Restzeit steht grün auf dem Laptop.
- **In der Pause** schläft er, und alle Seiten sind erlaubt. Die Restzeit ist orange.
- **Bei jedem Wechsel** kommen ein Ton und eine Benachrichtigung, und der Pudel schaut dich an.
- **Nach der Pause** hast du etwa 5 Sekunden, bevor er eine offene gesperrte Seite schließt.

## Schummelschutz

Schaltest du den Lernmodus während der Lernzeit aus, musst du erst 30 Sekunden warten und dann bestätigen.
Der Pudel schüttelt dabei den Kopf. Nach einer weiteren Minute verfällt die Anfrage.
Gesperrte Seiten kannst du bis zur letzten Runde nur hinzufügen, nicht entfernen.
In der Pause lässt sich der Lernmodus sofort ausschalten.

<img src="docs/stop-de.png" width="300" alt="Rückfrage vor dem Ausschalten mit Countdown">

## Bellen

Schließt du Opera während der Lernzeit, bellt der Pudel. Meist reicht die Zeit beim Schließen nicht
für den Ton, dann bellt er beim nächsten Start. In der Pause bellt er nicht.
Der Timer läuft jeweils mit der Restzeit weiter.

## Grenzen

- Die Pfote reicht bis zum oberen Seitenrand, weil Erweiterungen nicht über die Tableiste zeichnen können.
- Die Lage des Tabs ist geschätzt, weil Browser sie nicht verraten.
- Auf internen Seiten wie der Startseite erscheint der Pudel nicht.

## Aufbau

```text
manifest.json     Einstieg für Opera
src/background.js Tabs schließen, Timer, Bellen
src/rules.js      Regeln für Blacklist und Timer
src/dog/          Zeichnung, Animation und Verhalten des Pudels
src/i18n.js       deutsche und englische Texte
src/pages/        Einstellungen, Sprachauswahl, Hinweisseite, Ton
assets/           Symbole und Bellen
tests/            Tests (npm test, braucht nur Node.js)
_locales/         Name in der Erweiterungsliste
docs/             Bilder für diese README
```

## Ton

`assets/sounds/bellen.ogg`: [„Barking of a dog“](https://commons.wikimedia.org/wiki/File:Barking_of_a_dog.ogg) von Amada44,
Lizenz [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), Datei unverändert.
Die Signaltöne berechnet die Erweiterung selbst.

## Lizenz

Code und Zeichnungen stehen unter der [MIT-Lizenz](LICENSE). Das Bellen hat eine eigene Lizenz, siehe [Ton](#ton).
