# Website Schwimmverein Haren

Quellcode der Website des Schwimmvereins Haren (Ems) e. V.: [schwimmverein-haren.de](https://schwimmverein-haren.de)

## Funktionen

- **Inhalte über ein CMS:** Ankündigungen, Termine, Ansprechpartner, Trainer, Downloads und Protokolle liegen als JSON in `src/data/` und werden im Decap CMS (`/admin`) gepflegt.
- **Online-Aufnahmeantrag:** Formular mit React Hook Form und zod, Prüfung von IBAN und Telefonnummer, digitale Unterschrift und reCAPTCHA. Eine Netlify Function (`netlify/functions/signup.ts`) leitet den Antrag an die Mitgliederverwaltung weiter.
- **Facebook-Anbindung:** Eine zweite Netlify Function (`netlify/functions/facebook-webhook.ts`) empfängt neue oder geänderte Beiträge der Facebook-Seite und stößt einen neuen Build an.
- **Seiten:** Breitensport, Wettkampfsport, 24-Stunden-Schwimmen, Über uns, Downloads, FAQ, Kontakt, Spenden.

## Technik

Astro, React, TypeScript, Tailwind CSS und Flowbite, Decap CMS, Netlify (Hosting und Functions).

## Entwicklung

```bash
npm install
cp .env.example .env   # Werte eintragen
npm run dev            # netlify dev
npm run build          # astro check && astro build
```
