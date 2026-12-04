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
| Skrivna ur koden (`duration.ai.test.ts`) | | | |
| Skrivna ur specen (`duration.spec.test.ts`), före lagningen | | | |
| Skrivna ur specen, efter lagningen | | | |

**Ett test som var rött av rätt skäl, och vad som var fel i koden:**

**Ett genererat test vi strök eller skrev om, och varför:**

## 3. Felanalysen

| | |
|---|---|
| Jobbet som blev rött | |
| Modellens förklaring, i en mening | |
| Stämde den? | |
| Det vi behövde veta som inte stod i loggen | |

## Duellen

| Vårt planterade fel (en mening) | Hittade granskaren det? | Hittade motståndarparet det? |
|---|---|---|
| | | |

**Varför hittade, eller missade, modellen det?**
