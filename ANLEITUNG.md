# Earn Your Scroll – Anleitung für Paula

Kostenlose PWA (Progressive Web App) für iPhone und Windows. Keine Installation von Python, Node.js oder Xcode nötig. Die App erkennt Bewegungen über MediaPipe im Browser. Sie zählt vollständige Sit-up- und Liegestütz-Zyklen und einen zusammenhängenden 60-Sekunden-Unterarmstütz. Das ist eine Selbstdisziplin-Hilfe, keine echte iOS-Bildschirmzeitsperre.

## 1. GitHub Pages einrichten (Windows)

1. ZIP entpacken. Öffne github.com im Browser und melde dich mit deinem GitHub-Konto an.
2. Oben rechts auf + → New repository. Repository name: `earn-your-scroll`. Sichtbarkeit **Public** (für kostenloses GitHub Pages). Kein README nötig. Create repository.
3. Im leeren Repository auf „uploading an existing file“ klicken (oder Add file → Upload files).
4. **Alle Dateien aus dem entpackten Ordner** hochladen, nicht den ZIP-Ordner selbst. Wichtig: `index.html`, `style.css`, `app.js`, `logic.js`, `manifest.webmanifest`, `sw.js`, beide PNG-Icons und `ANLEITUNG.html` müssen direkt im Stammverzeichnis liegen. `ANLEITUNG.md`, `tests/` und `package.json` sind optional und nur für Entwickler. `.nojekyll` ist optional; wenn der Explorer sie nicht anzeigt, ist das hier kein Problem.
5. „Commit changes“ anklicken. Unter Settings → Pages → Build and deployment → Source: Deploy from a branch. Branch: main, Folder: / (root). Save.
6. Warten, bis GitHub den Link anzeigt (ggf. Seite aktualisieren). Er lautet normalerweise `https://DEIN-GITHUB-NAME.github.io/earn-your-scroll/`.
7. Link im Browser öffnen und „Kamera & Workout starten“ drücken; Zugriff erlauben. Die erste Modellinitialisierung benötigt Internet. HTTPS ist für Kamera und PWA erforderlich.

Das Repository und die Website sind öffentlich. Es befinden sich keine Trainingsergebnisse oder Videos im Repository. Keine geheimen Daten oder Tokens hochladen.

## 2. iPhone: Web-App auf den Home-Bildschirm

1. Den Link in Safari öffnen.
2. Teilen → „Zum Home-Bildschirm hinzufügen“ → ggf. „Als Web-App öffnen“ aktivieren → Hinzufügen.
3. Vom Home-Bildschirm starten. Bei Kameranutzung „Erlauben“ auswählen.

**Wichtig bei der Umleitung:** Die Aktion „URLs öffnen“ kann auf dem iPhone statt der installierten PWA Safari öffnen. Safari und die Standalone-PWA können getrennte lokale Speicher haben. Deshalb zunächst das Workout immer über dieselbe Safari-Ansicht starten, die der Kurzbefehl öffnet, oder bei Verwendung der Home-Bildschirm-App konsequent dort trainieren und dort den Freigabe-Knopf verwenden. Der externe Freigabestatus funktioniert unabhängig von den beiden lokalen Browser-Speichern.

## 3. So arbeitet die iOS-Umleitung

Die App speichert Wiederholungen und Erfolgsserie lokal. Kurzbefehle können diesen Browserspeicher nicht direkt lesen. Der Button „Heute freigeben“ erscheint erst, wenn alle Ziele erreicht sind. Er startet über Apples URL-Schema den Kurzbefehl `EYS Freigabe` und übergibt das **lokale Datum**, z. B. `2026-12-18`. Der Kurzbefehl speichert dieses Datum als Textdatei in iCloud Drive/Shortcuts. Ein zweiter Kurzbefehl vergleicht beim Öffnen einer der drei Apps diese Datei mit dem heutigen lokalen Datum. Am nächsten Tag ist der gespeicherte Wert automatisch ungültig.

Die Statusdatei enthält nur ein Datum; keine Kamera- oder Bewegungsdaten. iCloud Drive ist in der kostenlosen iCloud-Stufe nutzbar. Es ist kein bezahlter Dienst oder API-Schlüssel erforderlich.

Die deutschen Aktionsnamen können je nach iOS-Version leicht abweichen; englische Suchbegriffe stehen in Klammern.

### A. Datei initialisieren (einmalig)

- Prüfe in der Dateien-App, ob iCloud Drive aktiv ist und der Ordner `Shortcuts` (ggf. „Kurzbefehle“) existiert. Falls nicht, lege ihn an.
- Öffne die App Kurzbefehle → Kurzbefehle → +.
- Füge „Text“ hinzu und schreibe exakt `2000-01-01`.
- Füge „Name festlegen“ (Set Name) hinzu, Eingabe: Text, Name: `eys-status.txt`.
- Füge „Datei sichern“ (Save File) hinzu. Eingabe: Ergebnis von „Name festlegen“. Ziel: iCloud Drive → Shortcuts. „Nach Speicherort fragen“ ausschalten, „Überschreiben, falls Datei vorhanden“ einschalten. Falls die Aktion ein Unterpfad-Feld anbietet, setze `eys-status.txt` und verwende den Ordner Shortcuts als Basis.
- Einmal über ▶ ausführen und nötige Zugriffsfragen erlauben. In Dateien prüfen, dass `iCloud Drive/Shortcuts/eys-status.txt` existiert und nur 2000-01-01 enthält. Diesen Initialisierungs-Kurzbefehl kannst du danach löschen.

### B. Kurzbefehl `EYS Freigabe`

1. Neuer Kurzbefehl, exakt **EYS Freigabe** nennen (ohne Anführungszeichen).
2. „Aktuelles Datum“ (Current Date) hinzufügen.
3. „Datum formatieren“ (Format Date), Eingabe aktuelles Datum, Datumsformat „Benutzerdefiniert“, Format exakt `yyyy-MM-dd` (kleines yyyy, großes MM, kleines dd). Zeitformat „Keine“, falls separat angezeigt. Verwende den gregorianischen Kalender, falls auswählbar.
4. Aktion „Wenn“ (If): Eingabe **Kurzbefehle-Eingabe** (Shortcut Input, über Variablenauswahl; ggf. im Kurzbefehleditor die Eingabe aus anderen Apps zulassen), Bedingung „ist“ (is), Wert **Formatiertes Datum** (magische Variable aus Schritt 3, nicht den Namen hineintippen).
5. Innerhalb des Wenn-Zweigs:
   - „Text“ mit der magischen Variable **Formatiertes Datum** als einzigem Inhalt.
   - „Name festlegen“: Eingabe Text, Name `eys-status.txt`.
   - „Datei sichern“: Ergebnis von „Name festlegen“, Ordner iCloud Drive/Shortcuts, Nach Speicherort fragen aus, Überschreiben an. Ziel muss dieselbe Datei wie A sein.
   - „Mitteilung anzeigen“: „Heute freigegeben!“
6. Im „Sonst“-Zweig: „Mitteilung anzeigen“ mit „Ungültiges Datum – bitte Workout in Earn Your Scroll abschließen.“
7. Fertig. Der Kurzbefehl wird normalerweise nur durch den Freigabe-Button aufgerufen. Er ist bewusst nicht manipulationssicher: Er prüft lediglich das Datum, nicht die Kameradaten.

Schema:
```
Aktuelles Datum → Datum formatieren (yyyy-MM-dd)
Wenn Kurzbefehle-Eingabe ist Formatiertes Datum
  Text [Formatiertes Datum]
  Name festlegen: eys-status.txt
  Datei sichern in iCloud Drive/Shortcuts (überschreiben)
  Mitteilung anzeigen: Heute freigegeben!
Sonst
  Mitteilung anzeigen: Ungültiges Datum
Ende Wenn
```

### C. Kurzbefehl `EYS Kontrolle`

1. Neuen Kurzbefehl mit Namen **EYS Kontrolle** anlegen.
2. „Aktuelles Datum“ → „Datum formatieren“ mit benutzerdefiniertem Format `yyyy-MM-dd`, exakt wie B.
3. „Datei aus Ordner abrufen“ (Get File from Folder): Ordner iCloud Drive/Shortcuts, Dateipfad `eys-status.txt`. Option „Fehler, wenn nicht gefunden“ ausschalten, sofern verfügbar.
4. „Wenn“: Ergebnis der Datei-Aktion „hat einen Wert“ (has any value). Im Wenn-Zweig:
   - „Text aus Eingabe abrufen“ (Get Text from Input) mit der Datei als Eingabe.
   - Innere „Wenn“-Aktion: Text aus Eingabe „ist“ Formatiertes Datum (magische Variable aus Schritt 2).
   - Innerhalb dieses inneren Wenn-Zweigs: „Diesen Kurzbefehl stoppen“ (Stop This Shortcut). Dann passiert nichts und die gerade geöffnete App bleibt offen.
   - Den Sonst-Zweig leer lassen, Ende Wenn.
5. Äußeren Wenn-Zweig schließen. Dahinter (außerhalb beider Wenn-Blöcke) Aktion „URL“ mit deinem echten GitHub-Pages-Link.
6. „URLs öffnen“ (Open URLs) mit der URL als Eingabe. Speichern.

Schema:
```
Aktuelles Datum → Datum formatieren (yyyy-MM-dd)
Datei aus Ordner abrufen: Shortcuts / eys-status.txt
Wenn Datei hat einen Wert
  Text aus Eingabe abrufen: Datei
  Wenn Text ist Formatiertes Datum
    Diesen Kurzbefehl stoppen
  Ende Wenn
Ende Wenn
URL: https://DEIN-GITHUB-NAME.github.io/earn-your-scroll/
URLs öffnen
```

Wenn iOS die Option zum Überspringen fehlender Dateien nicht anbietet, muss die Datei aus A bestehen bleiben. Bei iCloud-/Dateifehlern kann die Automation abbrechen, ohne umzuleiten; das ist kein Sicherheitsmechanismus.

### D. Automatische Umleitung für exakt drei Apps

1. In „Kurzbefehle“ unten auf „Automation“ → + → „App“.
2. Bei „App auswählen“ **WhatsApp**, **Instagram** und **Snapchat** markieren. Falls Mehrfachauswahl nicht angeboten wird, erstelle je App eine Automation.
3. Nur „Wird geöffnet“ aktivieren, nicht „Wird geschlossen“.
4. „Sofort ausführen“ auswählen (bei älteren iOS-Versionen „Vor Ausführen bestätigen“ ausschalten). Optional „Bei Ausführung benachrichtigen“ ausschalten.
5. Weiter → bestehenden Kurzbefehl **EYS Kontrolle** auswählen. Wenn nur ein leerer Editor angeboten wird: Aktion „Kurzbefehl ausführen“ hinzufügen und EYS Kontrolle auswählen.
6. Fertig. Andere Apps sind nicht in diesem Trigger enthalten und bleiben unberührt.

### E. Test auf deinem iPhone

- Solange in der Statusdatei 2000-01-01 steht, öffne Instagram, WhatsApp und Snapchat einzeln. Jede sollte nach kurzem Öffnen zur Trainingsseite wechseln.
- Öffne die Trainingsseite, starte die Kamera und beende alle drei Übungen. Tippe auf „Heute freigeben“. Erlaube ggf. das Öffnen des Kurzbefehls.
- Prüfe die Mitteilung und die Statusdatei: Sie soll das tatsächliche heutige Datum enthalten. Wenn die Freigabe nicht übernommen wird, prüfe die Dateiendung, den Speicherordner, das Datumsformat und den Kurzbefehl-Namen.
- Öffne die drei Apps erneut. Sie sollen jetzt offen bleiben. Öffne auch eine andere App, etwa Karten: keine Umleitung.
- Für einen Test der erneuten Umleitung kannst du die Initialisierung aus A wiederholen (setzt nur die Kurzbefehle-Freigabe zurück, nicht die Workout-Historie). Anschließend kannst du den Freigabe-Knopf bei bereits erledigtem heutigem Workout erneut verwenden.
- Am nächsten Kalendertag startet die PWA mit 0/20, 0/10, 0/60, ihre Historie bleibt. Der alte Freigabestatus ist dann ungültig. Kein zeitgesteuerter Hintergrund-Reset nötig.
- Deaktivieren: Kurzbefehle → Automation → die App-Automation ausschalten. Du kannst sie jederzeit wieder aktivieren.

## 4. Workout richtig filmen

- Stelle das Handy stabil auf, seitlich zum Körper, sodass Schultern, Hüfte, Knie und Füße gleichzeitig erkennbar sind. Für Liegestütze und Plank müssen auch Arme und Hände zu sehen sein.
- Gute Beleuchtung, möglichst keine weiteren Personen im Bild. Querformat kann beim Filmen helfen.
- Sit-ups: Rücken tief, Knie gebeugt, aufrichten und wieder ablegen. Ein kompletter Zyklus zählt.
- Liegestütze: Arme zunächst strecken, kontrolliert absenken und wieder hochdrücken; ein kompletter Zyklus zählt.
- Plank: Unterarmstütz, Ellenbogen unter Schultern, Körper gerade. Bei einer ungültigen Haltung oder Erkennungslücke pausiert der Timer. Die bereits gezählten Sekunden bleiben für den heutigen Tag gespeichert; insgesamt sind 60 Sekunden nötig.
- Die Übungen laufen der Reihe nach. Die Kamera geht nach dem Workout automatisch aus. Bereits gezählte Wiederholungen bleiben bei einer Unterbrechung für den heutigen Tag gespeichert.
- Die Erkennung ist eine 2D-Heuristik, keine medizinische oder sportwissenschaftliche Technikbewertung. Kamerawinkel, Kleidung und Beleuchtung beeinflussen das Ergebnis; bei Fehlzählungen Position anpassen. Keine schmerzhaften Bewegungen erzwingen.

## 5. Technische Hinweise und Grenzen

- Kein Login, kein Backend, keine Abokosten. Kamera-Frames werden nicht aufgenommen oder übertragen. Beim Modellstart lädt der Browser Programmdateien von jsDelivr und das Modell von Google; diese Anbieter erhalten normale HTTP-Verbindungsdaten (z. B. IP). Nur die statische Oberfläche ist offline verfügbar; Kameramodell benötigt beim ersten Start und ggf. später eine Internetverbindung.
- Die PWA speichert Fortschritt und Datums-Historie im lokalen Browserspeicher. Löschen von Website-Daten entfernt diese Historie. Windows/iPhone und Safari/Home-Bildschirm-Speicher synchronisieren nicht.
- Der Button „Heute freigeben“ ist wegen iOS-Browserregeln ein notwendiger Benutzerschritt. Keine Garantie, dass iOS eine Weiterleitung automatisch ohne Rückfrage zulässt. Wenn die PWA URL-Schemata blockiert, verwende Safari für das Workout und tippe dort erneut.
- iOS-Kurzbefehle verhindern nicht das tatsächliche Öffnen von Apps. Eine App kann kurz sichtbar sein; die Automation kann verspätet laufen, deaktiviert werden oder fehlschlagen. Benachrichtigungen, Webversionen, Rückwechsel per App-Umschalter etc. können die Umleitung umgehen. Eine echte Sperre ist mit einer kostenlosen reinen PWA nicht möglich. Alle anderen Apps bleiben unverändert.
- Keine der mitgelieferten Dateien enthält Zugangsdaten. Die Datumdatei ist nicht als Sicherheitsnachweis gedacht.

## Quellen / Entwickler

- Apple App-Installation: https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios
- Apple URL-Schema: https://support.apple.com/guide/shortcuts/apd624386f42/ios
- Apple Automation: https://support.apple.com/de-de/guide/shortcuts/apd602971e63/ios
- GitHub Pages: https://docs.github.com/de/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- MediaPipe Pose Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js

Optionaler Entwicklungs-Test mit Node.js (kein npm install): `npm test`.
Lokales Testen mit Python: `python -m http.server 8000`, dann http://localhost:8000. Das iPhone benötigt für den regulären Betrieb den HTTPS-Link.
