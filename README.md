# WMS — Warehouse Management System

Et komplett lagerstyringssystem bygget med **Next.js 14 (App Router)**, **Supabase** (Postgres + Auth) og **Tailwind CSS**.

Dette er et frittstående prosjekt. Det ligger i mappen `wms/` i Simre-repoet, men har ingen avhengigheter til resten av repoet og kan flyttes rett ut i sitt eget repo (kopier hele `wms/`-mappen).

## Funksjoner

| Modul | Beskrivelse |
|-------|-------------|
| **Dashbord** | KPI-er, lav beholdning, åpne ordrer, siste lagerbevegelser |
| **Produkter** | Varekatalog med SKU, strekkode, enhet, kost/salgspris, bestillingspunkt og leverandør |
| **Lokasjoner** | Lagerplasser (sone / reol / hylle / bin), plukkbar/ikke |
| **Beholdning** | Antall per produkt og lokasjon, med manuell justering og flytting mellom lokasjoner |
| **Skann** | Slå opp produkt med kamera (strekkode/QR) eller manuell inntasting |
| **Leverandører** | Kontaktregister for innkjøp |
| **Innkjøp** | Innkjøpsordrer med varelinjer og **varemottak** til lokasjon |
| **Varemottak** | Oversikt over alle linjer som venter på mottak |
| **Ordrer** | Utgående ordrer med **plukk** fra lokasjon og forsendelse |
| **Brukere** | Rollebasert tilgang (viewer / operator / manager / admin) |

All lagerbevegelse går gjennom en **append-only `stock_movements`-logg**. En database-trigger holder `inventory`-tabellen synkronisert, så beholdningen er alltid sporbar og kan revideres.

## Roller

| Rolle | Tilgang |
|-------|---------|
| `viewer` | Lese alt |
| `operator` | + registrere mottak, plukk, justeringer, ordrer |
| `manager` | + redigere produkter, lokasjoner, leverandører |
| `admin` | + administrere brukere og roller |

Tilgangen håndheves med **Row Level Security** i Postgres (se `supabase/migrations/0002_rls.sql`), ikke bare i UI-et.

## Oppsett

### 1. Opprett et Supabase-prosjekt
Gå til [supabase.com](https://supabase.com), opprett et prosjekt, og hent `Project URL` og `anon`-nøkkelen under **Project Settings → API**.

### 2. Kjør databasemigreringene
Åpne **SQL Editor** i Supabase og kjør, i rekkefølge:
1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_rls.sql`
3. (valgfritt) `supabase/seed.sql` for eksempeldata

> Bruker du Supabase CLI: `supabase db push` kjører migreringene automatisk.

### 3. Miljøvariabler
```bash
cp .env.example .env.local
```
Fyll inn:
```
NEXT_PUBLIC_SUPABASE_URL=https://<ditt-prosjekt>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<din-anon-nøkkel>
```

### 4. Installer og kjør
```bash
npm install
npm run dev
```
Åpne <http://localhost:3000>.

### 5. Første bruker = admin
Den første brukeren du registrerer får rollen `viewer` automatisk. Gjør deg selv til `admin` ved å kjøre dette i Supabase SQL Editor:
```sql
update profiles set role = 'admin' where email = 'din@epost.no';
```
Deretter kan du administrere alle andre brukere fra **Brukere**-siden i appen.

## Teknisk

- **Next.js App Router** med server components og server actions — ingen separat API trengs.
- **`@supabase/ssr`** for cookie-basert auth som fungerer både på server og klient.
- **Middleware** (`src/middleware.ts`) friskner opp sesjonen og beskytter alle ruter utenom `/login`.
- **Transaksjonelle RPC-er** (`receive_po_line`, `pick_so_line`) sikrer at mottak/plukk, beholdning og ordrestatus oppdateres atomisk og at man ikke kan plukke mer enn det som er på lager.

## Mappestruktur
```
wms/
├── supabase/
│   ├── migrations/0001_init.sql   # tabeller, triggere, RPC-er, views
│   ├── migrations/0002_rls.sql    # row level security
│   └── seed.sql                   # eksempeldata
└── src/
    ├── middleware.ts
    ├── lib/
    │   ├── supabase/{client,server}.ts
    │   └── types.ts
    ├── components/                # Nav, ui, BarcodeScanner
    └── app/
        ├── login/                 # innlogging / registrering
        ├── auth/signout/          # utlogging
        └── (app)/                 # autentisert del med sidemeny
            ├── dashboard/
            ├── products/  locations/  inventory/  scan/
            ├── suppliers/  purchase-orders/  receiving/
            ├── orders/  users/
```

## Videre arbeid
Naturlige neste steg: utskrift av plukklister/PDF, serienummer/lot-sporing, syklustelling, flere lagre, og rapport-eksport til CSV.
