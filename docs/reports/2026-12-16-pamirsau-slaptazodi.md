---
date: 2026-12-16
commits: b9d0fdb..(dar neįkomituota, šaka side)
---

# „Pamiršau slaptažodį“: naują slaptažodį galima nusistatyti per laišką

## Ko prašei

Kad žmogus, pamiršęs slaptažodį, galėtų pats nusistatyti naują: įveda savo el. paštą, gauna lietuvišką laišką su
nuoroda, nustato naują slaptažodį ir lieka prisijungęs. Puslapis neturi išduoti, ar tokiu adresu kas nors
užsiregistravęs. Užduotis aprašyta `docs/requirements/REQ-2026-12-16-001-pamirsau-slaptazodi.md`.

## Ką gavai

- **Nuoroda „Pamiršote slaptažodį?“** prisijungimo lange (`/login`).

![Prisijungimo langas su nuoroda „Pamiršote slaptažodį?“ apačioje](img/2026-12-16-pamirsau-slaptazodi-1.png)

- **Puslapis „Slaptažodžio atkūrimas“** (`/forgot-password`). Įvedus adresą visada rodomas tas pats pranešimas,
  nesvarbu, ar paskyra yra. Taip pašalinis žmogus negali patikrinti, ar kas nors užsiregistravęs.

![Po užklausos: „Jei šiuo adresu yra paskyra, išsiuntėme laišką…“](img/2026-12-16-pamirsau-slaptazodi-2.png)

- **Lietuviškas laiškas** su mygtuku „Nustatyti naują slaptažodį“. Nuoroda galioja 1 valandą ir tik vieną kartą.

![Laiškas „Slaptažodžio atkūrimas – Mini CRM“ vietinėje bandomojoje pašto dėžutėje](img/2026-12-16-pamirsau-slaptazodi-3.png)

- **Tarpinis puslapis su mygtuku „Tęsti“.** Atidaryta nuoroda pati nieko nedaro. Kodėl: kai kurios pašto
  programos laiškų nuorodas „atidaro“ iš anksto, kad patikrintų, ar jos saugios. Jei nuoroda veiktų iškart, tokia
  patikra ją „sunaudotų“ dar prieš jums ją paspaudžiant.

![Puslapis su mygtuku „Tęsti“](img/2026-12-16-pamirsau-slaptazodi-4.png)

- **Puslapis „Naujas slaptažodis“** (`/reset-password`). Jame parašyta, kurios paskyros slaptažodį keičiate. Klaidos
  rodomos lietuviškai: per trumpas, nesutampa, toks pat kaip senas.

![Naujo slaptažodžio forma su klaida „Naujas slaptažodis turi skirtis nuo senojo.“](img/2026-12-16-pamirsau-slaptazodi-5.png)

- **Pranešimas „Slaptažodis pakeistas.“** sandorių puslapyje. Kartu paskyra atjungiama visuose kituose
  įrenginiuose, nes slaptažodis dažnai keičiamas, kai įtariama, kad kažkas kitas pateko į paskyrą.

![Sandorių puslapis ir pranešimas „Slaptažodis pakeistas.“ apačioje dešinėje](img/2026-12-16-pamirsau-slaptazodi-6.png)

- **Panaudota ar pasibaigusi nuoroda** grąžina į atkūrimo puslapį su paaiškinimu (nuotrauka - telefono pločiu).

![Telefone: „Nuoroda nebegalioja arba jau panaudota. Paprašykite naujos.“](img/2026-12-16-pamirsau-slaptazodi-7.png)

## Kaip išbandyti pačiam

Kompiuteryje turi veikti vietinė duomenų bazė (`npx supabase start`).

1. Paleisk programą: `npm run build && npm run start`, atidaryk `http://localhost:3000/signup` ir susikurk bandomą
   paskyrą, pvz. `bandymas@example.com`, slaptažodis `senas123`. Paspausk „Atsijungti“.
2. Prisijungimo lange paspausk „Pamiršote slaptažodį?“, įvesk `bandymas@example.com`, paspausk „Siųsti nuorodą“.
3. Atidaryk bandomąją pašto dėžutę `http://127.0.0.1:54324` (ten patenka visi vietiniai laiškai) ir laiške paspausk
   „Nustatyti naują slaptažodį“.
4. Paspausk „Tęsti“. Įvesk `senas123` abiejuose laukuose - turėtum matyti klaidą. Tada įvesk `naujas123` abiejuose.
5. Atsijunk ir pabandyk prisijungti senu slaptažodžiu, paskui nauju.

Turėtum matyti: po 4 žingsnio - sandorių puslapį ir pranešimą „Slaptažodis pakeistas.“; 5 žingsnyje senas
slaptažodis netinka, naujas tinka. Tą pačią laiško nuorodą paspaudus antrą kartą - „Nuoroda nebegalioja…“.

## Kas patikrinta

- Visi 310 automatinių testų praėjo; kiekvienas pakeistas programos failas patikrintas testais visas (100 %).
- 15 naršyklės testų praėjo, tarp jų naujas, kuris pereina visą kelią su tikru laišku: užklausa → laiškas → „Tęsti“ →
  naujas slaptažodis → senu prisijungti nebegalima, nauju galima; nuoroda veikia tik kartą. Kartota 4 kartus iš eilės.
- Programa sukompiliuojama, kodo stiliaus ir tipų patikros be klaidų.
- Rankiniu būdu: paskyra tikrai atjungiama kitame „įrenginyje“, o naršyklė, kurioje keitėte slaptažodį, lieka
  prisijungusi.
- Saugumo patikros (kelios, kiekvienai daliai atskirai) rimtų problemų nerado. Kas rasta smulkesnio, pataisyta,
  išskyrus žemiau išvardytus dalykus. Nepriklausomas kito modelio (Codex) patikrinimas ir galutinis auditas - be
  pastabų.

## Kas nepatikrinta ir kokios rizikos

- **👤 Internete (Vercel) laiškas dar angliškas ir nuoroda neveiks**, kol neįklijuosite šablono Supabase valdymo
  puslapyje. Vietinis šablonas internetiniam projektui negalioja. Ką daryti:
  1. Supabase valdymo puslapyje atsidarykite projektą → **Authentication** → **Emails** → **Templates** →
     **Reset password**.
  2. **Subject** (antraštė): `Slaptažodžio atkūrimas – Mini CRM`
  3. **Body** (turinys): visas failo `supabase/templates/recovery.html` turinys (nukopijuokite jį visą, nuo
     `<!DOCTYPE html>` iki `</html>`).
  4. Išsaugokite. **Authentication → URL Configuration → Site URL** turi būti jūsų Vercel adresas (ne `localhost`),
     nes nuoroda laiške sudaroma iš jo.
  5. Patikrinkite: internetinėje versijoje paspauskite „Pamiršote slaptažodį?“ savo adresu ir pažiūrėkite laišką.
- **Laiško kelias automatiškai tikrinamas tik jūsų kompiuteryje.** GitHub patikrose bandomoji pašto dėžutė
  išjungta, todėl ten tas testas praleidžiamas (su paaiškinimu), o kiti testai vyksta.
- **Internete įmontuotas Supabase paštas siunčia tik kelis laiškus per valandą.** Jei per valandą slaptažodį atkurti
  bandys keli žmonės, dalis laiškų neateis. Sprendimas - savas pašto siuntimo paslaugos ryšys (atskiras darbas).
- **Sprendimas jums:** prisijungęs žmogus gali atsidaryti „Naujas slaptažodis“ ir pakeisti slaptažodį neįvesdamas
  senojo (taip Supabase veikia iš anksto). Rizika - tik jei kas nors prieina prie jūsų atrakinto, prisijungusio
  kompiuterio. Galima įjungti Supabase nustatymą, kuris tokiu atveju paprašytų prisijungti iš naujo.
- **Atidėta jūsų sprendimu** (įrašyta užduočių faile „Vėlesni darbai“): apsauga nuo robotų (CAPTCHA) atkūrimo
  formoje, Next.js atnaujinimas (žinomos spragos buvo dar prieš šį darbą), draudimas rodyti programą kitų svetainių
  rėmeliuose.
- Smulkmena: jei jau prisijungęs žmogus paspaudžia panaudotą nuorodą, jis nukeliauja į sandorius, bet adreso juostoje
  trumpam lieka `/forgot-password?expired=1`.

## Jei kas negerai

Pasakyk agentui: „atšauk slaptažodžio atkūrimo pakeitimus“. Darbas dar neįkomituotas (šaka `side`); jį sudaro failai,
išvardyti `docs/tasks/done/tasks-REQ-2026-12-16-001-pamirsau-slaptazodi.md` skiltyje „Relevant Files“, ir
`supabase/config.jsonc` laiško šablono nustatymai.
