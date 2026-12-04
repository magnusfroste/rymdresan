# Rymdresan

Fysik för åk 7–9 om universum: solsystemet i skala, avstånd i ljusår och tiopotenser, gravitation och
banor, stjärnors liv och månens faser. Ren HTML, CSS och JavaScript utan byggsteg, byggd på Skolappars
startmall "stationer" (`core.js` är motorn, innehållet ligger i `app.js`).

## Stationerna
1. **Skalan** – dra markören dit planeten ligger på en linje i astronomiska enheter (AE). Varje planet
   ligger kvar, så solsystemet byggs upp. Dessutom: hur länge ljuset färdas till en planet, och solen som
   en fotboll – hur långt bort ligger planeterna då? 6 uppgifter av 21.
2. **Ljusåren** – dra till rätt tiopotens (km) på en skala från ISS till kanten av det observerbara
   universum, räkna om ljusår till km i grundpotensform, "att se långt bort är att se bakåt i tiden",
   och ordna saker från jorden till universum efter storlek. 6 uppgifter av drygt 25.
3. **Banor** – Newtons kanon: utforska först, gissa sedan vad som händer vid en given fart och skjut,
   träffa ett mål (cirkelbana, ellips, flykt, andra sidan jorden) och räkna med massa, tyngd och g.
4. **Stjärnans liv** – gissa först om en tung stjärna lever längre eller kortare än solen, prova sedan en
   modell där massan (0,5–25 solmassor) styr färg, livslängd och slut. Sedan: lägg en stjärnas liv i ordning (som solen eller mycket tung, ett kort hör inte hit)
   och dra påståenden till "Som solen", "Mycket tung" eller "Båda". 6 uppgifter av drygt 20.
5. **Månens faser** – dra månen runt jorden sedd ovanifrån och se fasen från jorden. Namnge fasen,
   placera månen efter en bild och förklara (jordens skugga är en vanlig missuppfattning).
6. **Slutprovet** – 8 av 27 frågor, ett försök, förklaring efter varje svar.

Varje runda: förklaring efter varje svar – ett fel svar får också en förklaring av just den missuppfattningen, en uppgift man missat kommer tillbaka en gång på slutet
(utan poäng), resultat med stjärnor och en rad "Det här kan du nu" kopplad till läroplanen, och en fråga att prata om i
klassen. Under rundan syns hur många rätt i rad man har. En station är "klar" med högst ett fel på första
försöket (5 av 6, 7 av 8) och märks så på startsidan. I Ljusåren kan man be om ett löst exempel innan man
räknar om ljusår till km.

## Läroplanen (Lgr22)
- **FY.7-9.1.1** – Universums uppkomst, uppbyggnad och utveckling samt förutsättningar för att finna planeter och liv i andra solsystem.
- **FY.7-9.1.9** – Krafter, rörelser och rörelseförändringar samt hur kunskaper om detta kan användas, till exempel i frågor om trafiksäkerhet.
- **FY.7-9.1.6** – Hur ljus breder ut sig, reflekteras och bryts.
- **MA.7-9.1.3** – Tal i potensform. Grundpotensform för att uttrycka små och stora tal samt användning av prefix.

Samma id står i `curriculum.json` och i appens lärarvy.

## Fakta
Avstånden är avrundade. Banor är en förenklad modell utan luft: kanonen står på ett överdrivet högt
berg och farterna 7,9 km/s (cirkelbana) och 11,2 km/s (flykthastighet) gäller nära jordytan.

## Teknik
Inga paket, inga externa anrop utom Skolappars kodsnutt `kotten.js`. Ljud görs i webbläsaren, ingen
talsyntes. Stjärnor sparas bara på enheten. Kottens hörn (uppe till vänster, 80 × 80 px) är tomt.
