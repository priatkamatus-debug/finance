# Moje financie — bezplatná mobilná aplikácia

Vlastná **PWA aplikácia** na evidenciu príjmov, výdavkov, presunov na sporenie a porovnanie mesiacov. Je navrhnutá pre mobil aj počítač a nevyžaduje žiadnu platenú databázu ani účet v aplikácii.

## Čo už funguje

- Zapisovanie, úprava a odstránenie príjmov, výdavkov a presunov na sporenie/investície.
- Kategórie podľa súboru `vyúčto.xlsx` (strava, auto, domácnosť, šport, XTB atď.).
- Prehľad aktuálneho mesiaca: príjmy, výdavky, presuny a zostávajúce peniaze.
- Koláčové rozdelenie výdavkov podľa kategórií.
- Porovnanie posledných šiestich mesiacov a porovnanie kategórií s predchádzajúcim obdobím.
- Nové obdobie automaticky používa rovnaké kategórie, ale výpočty a zápisy sú nezávislé od predošlého.
- Voliteľný začiatok obdobia **1. alebo 10. deň** mesiaca (predvolené 10., podľa štruktúry pôvodného Excelu).
- Pravidelné položky (napr. výplata, hypotéka, internet) sa zobrazia každý mesiac ako čakajúce na potvrdenie; do výpočtov sa započítajú až po kliknutí na **Zapísať**.
- Záloha/obnova JSON a export CSV pre Excel.
- Offline použitie po prvom načítaní z HTTPS adresy.

## Ako ju bezplatne spustiť v mobile

Najjednoduchšia cesta je **GitHub Pages**. Na osobnú aplikáciu stačí účet GitHub Free a verejný repozitár. Verejný bude iba **kód aplikácie**, nie tvoje finančné zápisy.

1. Rozbaľ ZIP balík na počítači.
2. Otvor [github.com](https://github.com/) a vytvor si bezplatný účet, ak ho ešte nemáš.
3. Vytvor nový **Public** repozitár, napríklad `moje-financie`.
4. Nahraj obsah priečinka `moje_financie_app` do koreňového adresára repozitára; zachovaj priečinok `icons`. Súbor `README.md` je voliteľný.
5. V repozitári otvor **Settings → Pages**, ako zdroj nastav **Deploy from a branch**, vetvu **main** a priečinok **/(root)** a ulož.
6. Po publikovaní sa stránka otvorí na adrese v tvare `https://TVOJE-MENO.github.io/moje-financie/` (presnú adresu ukáže GitHub v Pages).
7. **Android (Chrome):** otvor stránku → menu ⋮ → **Inštalovať aplikáciu** alebo **Pridať na domovskú obrazovku**.
8. **iPhone (Safari):** otvor stránku → **Zdieľať** → **Pridať na plochu**.

### Dôležité k súkromiu

- Finančné údaje sa ukladajú **iba lokálne v prehliadači/zariadení** (localStorage). Nikam sa automaticky neposielajú.
- Neumiestňuj do verejného repozitára Excel s financiami, JSON zálohy ani CSV exporty.
- Pri vymazaní dát prehliadača, odinštalovaní aplikácie alebo zmene telefónu môžeš o uložené údaje prísť. **Pravidelne exportuj zálohu JSON a ulož si ju mimo telefónu.**
- Zápisy sa v tejto verzii **nesynchronizujú** medzi mobilom a počítačom; prenos je možný cez export a import zálohy.
- Údaje nie sú šifrované heslom. Ak má iná osoba prístup do odomknutého zariadenia a tvojho profilu prehliadača, môže ich vidieť.
- Publikovať nemusíš cez GitHub Pages: balík je obyčajná statická webová aplikácia a dá sa hostovať aj na inom HTTPS hostingu.
- Pre inštaláciu a offline servisnú cache musí byť dostupná z HTTPS (alebo localhost pri testovaní). Samotný otvorený HTML súbor v mobile sa nemusí správať ako nainštalovaná aplikácia.

## Ako sa počíta zostatok

**Voľný zostatok = príjmy − výdavky − presuny na sporenie/investície.**

Presun na XTB alebo odkladací účet teda znižuje sumu, ktorú máš voľnú na použitie, ale nepočíta sa medzi spotrebované peniaze.

## Technické informácie

- Čisté HTML, CSS a JavaScript, bez frameworkov a externých CDN.
- Offline Service Worker a manifest PWA.
- Žiadne API kľúče, databáza, reklamy ani meranie návštevnosti.
- Dáta ostávajú na tej istej webovej adrese a v tom istom profile prehliadača.

Aplikácia je prvá použiteľná verzia. Pri dlhodobom používaní je najdôležitejšie pravidelné zálohovanie.
