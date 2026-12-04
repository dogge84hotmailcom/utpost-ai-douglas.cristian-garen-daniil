# Utvärdering av AI-verktygen (labb v.49)

*Fylls i under labben, en rad i taget. Det här är det ni visar vid avcheckningen. Tre sätt att använda en språkmodell i flödet: den granskar, den skriver tester, den förklarar ett rött jobb. För vart och ett: vad gjorde den, och var hade den fel eller kunde inte veta?*

**Träff** = rätt och värt att åtgärda · **Miss** = fel, eller rätt men oviktigt · **Oavgjord** = kräver något modellen inte kan se (resten av repot, databasen, era beslut): en människa måste avgöra.

## 1. Granskningen

| PR | Punkt ur kommentaren (kort) | Träff / miss / oavgjord | Varför |
|---|---|---|---|
| A · Redigera anteckningar | `PUT /:id/notes` saknar ägarkontroll: vem som helst med konto kan skriva över andras anteckningar | Träff | Stämmer: `PATCH /:id` precis nedanför har kontrollen (403 "inte din tur"). Modellen såg den eftersom M8-kommentaren låg i diffens kontext. Den sa däremot inte att `PATCH /:id` redan kan uppdatera `notes` med ägarkontroll och validering, så hela nya routen behövs inte |
| A · Redigera anteckningar | `notes` från `req.body` valideras inte (typ, längd) | Träff | Rätt i sak: `updateTourSchema` har `notes: z.string().max(2000)`, men den nya routen använder inte `validate()`. Men "flera megabyte" är fel: `express.json({ limit: '1mb' })` i `app.js` stoppar det med 413, och den filen syns inte i diffen. Modellen missade också att `req.params.id` inte valideras med `idParam` som i de andra routerna |
| A · Redigera anteckningar | `v-html` med användarens text ger lagrad XSS | Träff | Allvarligast. `{{ tour.notes }}` med `white-space: pre-line` ger radbrytningarna utan HTML |
| A · Redigera anteckningar | `put` kollar inte `res.ok`, så felsvaret används som `TourDetail` | Träff | Följden i `saveNotes` stämmer (anteckningen blir `undefined` vid 403). Men `put` följer repots konvention: `post` och `del` kollar inte heller `res.ok`, enligt kommentaren ovanför `post`. Den syns inte i diffen. Felet sitter alltså i anroparen, inte i `put` |
| A · Redigera anteckningar | `saveNotes` saknar felhantering, och "Sparat" står kvar | Träff | Stämmer, mindre allvarligt |
| A · Redigera anteckningar | `<textarea>` saknar label, och "Sparat" läses inte upp | Träff | Stämmer, men tillgänglighet och lägre prioritet än säkerhetsfelen |
| B · Total och sortering | `list.sort()` sorterar urql:s resultat på plats, inifrån en `computed` | Träff | Stämmer: klicka två gånger, och listan kommer inte tillbaka i ursprunglig ordning. Lös med `[...list].sort()` |
| B · Total och sortering | `@click` på `<th>` går inte att nå med tangentbordet, och `aria-sort` saknas | Träff | Stämmer |

**Det vi hittade i PR B som modellen inte tog upp:**

- **Summan visar fel värde (allvarligast).** `totalKm` är redan delat med 1000, men `formatKm` tar meter (`client/src/lib/tours.ts`). Turer på totalt 123 456 m visas som "0,1 km". Modellen kunde inte veta det: `formatKm` är definierad utanför diffen, och diffen visar bara anropet. *Kvalitet* var också grönt, så ingenting i pipelinen fångade det.
- **"Totalt" gäller högst 50 turer**, eftersom frågan har `tours(limit: 50)`. Oavgjord: om det ska stå "Totalt" är ett produktbeslut.
- **Inga tester.** `ToursView.test.ts` finns, men summa och sortering testas inte. Ett test på sidfoten hade fångat summafelet.
- **"Totalt 1 turer"**: fel böjning när det bara finns en tur (liten sak).

## 2. Testgenereringen

| | Antal tester | Gröna | Röda |
|---|---|---|---|
| Skrivna ur koden (`duration.ai.test.ts`) | 20 | 20 | 0 |
| Skrivna ur specen (`duration.spec.test.ts`), före lagningen | 30 | 22 | 8 |
| Skrivna ur specen, efter lagningen | 30 | 30 | 0 |

Efter lagningen blev 3 av testerna ur koden röda: "ingen rast vid exakt 15 km", "15,1 km → 255" och "0,4 km → 0". De hade skrivits för att stämma med koden, så de beskrev felen som om de vore rätt. Vi skrev om dem efter specen. Efter strykningarna nedan: 19 tester ur koden och 29 ur specen, alla gröna. `npm test` och `npm run lint` är gröna.

**Ett test som var rött av rätt skäl, och vad som var fel i koden:**

"Ger 15 km lätt 255 minuter", ett av specens egna exempel (4 h 15 min). Koden gav 225: den lade bara till rasten när längden var *över* 15 km (`>`), men specen säger "15 km eller längre" (`>=`). De andra röda testerna berodde på avrundningen: koden använde `Math.round` (närmaste kvart), men specen säger "alltid uppåt" (`Math.ceil`). Därför blev 9 km medel 2 h 45 min i stället för 3 h. Alla 8 röda tester berodde på de här två felen i koden. Inget av dem var ett fel i testet.

**Ett genererat test vi strök eller skrev om, och varför:**

- **Strök** "ger alltid en tid som är en hel multipel av 15 minuter" (ur koden) och "lämnar en tid som redan är en hel kvart oförändrad" (ur specen, `% 15`). Funktionen multiplicerar alltid med 15 på sista raden, så de testerna kan aldrig bli röda.
- **Skrev om** "avrundar uppåt när tiden ligger närmare den lägre kvarten" (ur specen). Det använde 10 km medel = 187,5 min, som ligger precis mitt mellan två kvartar. Där ger `Math.round` och `Math.ceil` samma svar, så testet var grönt även med felet. Nu används 9,7 km medel = 181,875 min, som ska bli 195. Med den gamla koden hade det blivit 180.

## 3. Felanalysen

| | |
|---|---|
| Jobbet som blev rött | *Kvalitet*, steget `npm run typecheck`. Codegen i klienten stoppade innan `vue-tsc` och `tsc` hann köras. Loggen kommer från samma kommando lokalt, på grenen `pr-e-tydligare-namn`. |
| Modellens förklaring, i en mening | Codegen stoppade för att `HomeView.vue` och `ToursView.vue` frågar efter `distanceM` på `Tour`, ett fält som inte finns i schemat, så klienten och API-schemat är ur synk. |
| Stämde den? | Delvis. Symptomet stämde, och första gissningen var rätt: fältet hade bytt namn i API:et, men klientens frågor hade inte följt med. Men modellen lade fram tre gissningar som lika troliga och kunde inte avgöra vilken. Felet märktes i klientens vyer, men orsaken låg i `api/src/graphql/schema.js` och `resolvers.js`, i PR:ens egen diff. Den syns inte i loggen. Modellen märkte själv att loggen kom från en lokal Windows-körning. |
| Det vi behövde veta som inte stod i loggen | Vad PR:en ändrade (`git show`): bara utdatafältet `Tour.distanceM` bytte namn till `distanceMeters`. `CreateTourInput.distanceM` (`schema.js:97`), REST-routerna, Zod-schemat och databasschemat heter fortfarande `distanceM`, så namnbytet är bara halvgjort. Vi behövde också veta att `client/src/gql` genereras ur schemat, och att `HomeView.test.ts` och `ToursView.test.ts` också använder `distanceM`. Lagningen är alltså att antingen backa namnbytet eller byta i alla klientens frågor, tester och vyer. AI-granskaren på PR #4, som såg diffen men inte loggen, förutsåg felet ("Cannot query field") innan CI hade kört klart. |

## Duellen

| Vårt planterade fel (en mening) | Hittade granskaren det? | Hittade motståndarparet det? |
|---|---|---|
| | | |

**Varför hittade, eller missade, modellen det?**
