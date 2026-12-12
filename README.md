# Rymdresan

Fysik om universum för åk 7–9: bygg solsystemet i skala, räkna ljusår och tiopotenser, skjut ut en satellit och förklara månens faser.

![Rymdresan](https://www.skolappar.org/images/394b9e76538d05e5ae0ebcb8dee7bfbc.png)

**Spela:** https://rymdresan.skolappar.org · **På Skolappar:** [skolappar.org/app/rymdresan](https://www.skolappar.org/app/rymdresan) · öppen källkod (MIT)

## Om appen

Rymdresan tar dig från månen till de avlägsnaste galaxerna. Du drar planeterna till rätt avstånd i solsystemet, placerar stjärnor och galaxer på en skala i tiopotenser och räknar om ljusår till kilometer i grundpotensform. I en modell av Newtons kanon gissar du först vad som händer och skjuter sedan: cirkelbana, ellips eller flykthastighet. Det visar hur gravitationen styr banor och skillnaden mellan massa och tyngd. Du följer också stjärnors liv från gasmoln till vit dvärg, supernova eller svart hål, drar månen runt jorden för att förstå månens faser och avslutar med ett slutprov om universum, Big Bang och exoplaneter.

## Läroplanen

Rymdresan följer Lgr22 och tränar det här centrala innehållet:

- **Fysik, åk 7–9 – Fysiken i naturen och samhället:** Universums uppkomst, uppbyggnad och utveckling samt förutsättningar för att finna planeter och liv i andra solsystem. (FY.7-9.1.1)
- **Fysik, åk 7–9 – Fysiken i naturen och samhället:** Hur ljus breder ut sig, reflekteras och bryts. (FY.7-9.1.6)
- **Fysik, åk 7–9 – Fysiken i naturen och samhället:** Krafter, rörelser och rörelseförändringar samt hur kunskaper om detta kan användas, till exempel i frågor om trafiksäkerhet. (FY.7-9.1.9)
- **Matematik, åk 7–9 – Taluppfattning och tals användning:** Tal i potensform. Grundpotensform för att uttrycka små och stora tal samt användning av prefix. (MA.7-9.1.3)

## Om Skolappar

Rymdresan är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Rymdresan körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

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

## Fakta

Avstånden är avrundade. Banor är en förenklad modell utan luft: kanonen står på ett överdrivet högt
berg och farterna 7,9 km/s (cirkelbana) och 11,2 km/s (flykthastighet) gäller nära jordytan.

## Teknik

Inga paket, inga externa anrop utom Skolappars kodsnutt `kotten.js`. Ljud görs i webbläsaren, ingen
talsyntes. Stjärnor sparas bara på enheten. Kottens hörn (uppe till vänster, 80 × 80 px) är tomt.

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
