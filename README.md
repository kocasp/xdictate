# Xdictate: darmowe dyktowanie dla radiologów, po polsku

Program na Windows i macOS, który zamienia mowę w gotowy tekst opisu badania.

- [Strona programu](https://kocasp.github.io/xdictate/)
- [Pobierz na Windows](https://github.com/kocasp/xdictate/releases/latest/download/Xdictate-win.exe)
- [Pobierz na macOS](https://github.com/kocasp/xdictate/releases/latest/download/Xdictate-mac.dmg)
- [Wszystkie wydania](https://github.com/kocasp/xdictate/releases)

- Cena: za darmo. Limit: 180 minut nagrań dziennie na użytkownika.
- Systemy: Windows (64-bit) i macOS. Wersja 0.3.3 beta.
- Język dyktowania: polski.
- Działa z każdym programem, w którym można pisać: tekst trafia w miejsce kursora. Nie wymaga integracji z systemem szpitalnym.
- Tekst pojawia się podczas mówienia, a po zakończeniu całe nagranie jest rozpoznawane jeszcze raz. Lekarz sprawdza i poprawia tekst przed wklejeniem.
- Wymiary zapisuje cyframi: „siedem na dziewięć milimetrów” to „7 x 9 mm”.
- Własne wzory opisów: znane zdania dostają interpunkcję i układ z opisów użytkownika.
- Własne preferowane słowa, dyktowana interpunkcja („nowa linia”, „dwukropek”) i własne skróty klawiszowe.
- Wymaga internetu i bezpłatnego konta zakładanego w programie. Mowę rozpoznaje ElevenLabs. Nagrania, teksty i poprawki są zapisywane na serwerze w Warszawie i służą do ulepszania rozpoznawania. Program zgłasza też swoje błędy, bez podyktowanego tekstu. Nie należy dyktować danych pozwalających rozpoznać pacjenta.
- To edytor tekstu, nie wyrób medyczny.

## O tym repozytorium

Kod strony programu. Bez bibliotek i bez budowania. Wygląd jest wzięty z programu. `film.js` rysuje w WebGL2 film policzony z prawdziwej tomografii (źródło i licencja: `video/README.md`): kursor miesza obraz jak ciecz. Pliki `-s` są dla telefonów. `page.js` steruje resztą, a `tour.js` symuluje pracę programu przy przewijaniu. Teksty w symulacji to prawdziwe wyniki programu dla takich zdań. Poprzedni film z sercem jest pod tagiem `film-serce`.

Przyciski pobierają pliki z najnowszego wydania (Releases): `Xdictate-win.exe` i `Xdictate-mac.dmg`. Po nowym wydaniu zmień numer wersji w `index.html` (także w danych JSON-LD), `llms.txt`, tym pliku i datę w `sitemap.xml`.

Krój pisma: [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat), licencja OFL (`OFL.txt`).
