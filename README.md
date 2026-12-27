# Pokeborne — Offline & LAN Co-op

A [patch.gg/play/dfazage/pokeborne](https://patch.gg/play/dfazage/pokeborne) játék letöltött, helyben futtatható változata saját, függőségmentes Node.js szerverrel.

## Indítás

Duplán kattints a `start.bat` fájlra, vagy futtasd terminálból:

```powershell
node server.js
```

Ezután nyisd meg böngészőben: `http://localhost:8080`

Ha egy ritkábban használt fájl még hiányozna és online vagy, a `--proxy-missing` kapcsolóval a szerver automatikusan letölti és elmenti a `public/` mappába:

```powershell
node server.js --proxy-missing
```

## Co-op (helyi hálózaton / LAN-on)

A szerver a `0.0.0.0:8080` címen figyel, és induláskor kiírja a helyi LAN IP-címedet is (pl. `http://192.168.1.50:8080`).

- Másik gépen / telefonon ugyanazon a Wi-Fi-n vagy VPN-en (pl. Radmin VPN / Tailscale / ZeroTier) nyisd meg a kiírt LAN címet.
- A kliens automatikusan a helyi szerver WebSocket végpontját (`ws://<host>/salon/<CODE>`) használja a co-op szobákhoz és a Gauntlet/Duel módhoz is.
- Ha a host kilép egy szobából, a szerver automatikusan átadja a host szerepet a következő játékosnak.
- Ugyanazon a gépen két böngészőfülben is kipróbálható.
- Aktív szobák megtekintése: `http://localhost:8080/api/rooms`

## Mentések és fiókok

- Offline játékhoz **nem kell bejelentkezni**: minden mentés helyben, a böngésző `localStorage`-ében tárolódik.
- A beépített `/account` API helyben helyettesíti az `account.pokeborne.fun` szervert (adatok: `data/accounts.json`). Bejelentkezéskor bármilyen email megadható, és a konzolra kiírt / tetszőleges 6 számjegyű kód elfogadásra kerül.
- A telemetria (`/telemetry/*`) helyben `204 No Content`-tel válaszol, hogy ne legyenek hálózati hibák a konzolban.

## Soulslike irányítás & combat impact mod

A `mod/` mappában lévő mod átalakítja az irányítást és felerősíti az ütések / kapott sebzések érzetét:

- **Irányítási profilok** (`F9` vagy a bal alsó `SOULS · F9` gomb):
  - **Soulslike** (alapértelmezett):
    - Billentyűzet/Egér: `Space` = Roulade / nyomva tartva Sprint (Expedition módban is!), `LMB` = könnyű ütés, `RMB` vagy `Shift + LMB` = erős / töltött ütés, `Shift` = Block/Parry, `Q`/`E` = Skill 1/2 (CT1/CT2), `Middle Click`/`Tab` = Lock-on, `F` = Kivégzés/Interakció, `R` = Gyógyítás, `C`/`Ctrl` = Ugrás.
    - Gamepad (Elden Ring / Dark Souls): `RB`/`R1` könnyű, `RT`/`R2` erős, `LB`/`L1` block/parry, `LT`/`L2` CT1, `B`/`Circle` roulade/sprint, `A`/`Cross` ugrás, `X`/`Square` gyógyítás, `Y`/`Triangle` exec/interakció, `D-pad ↑` CT2, `R3` lock-on, `L3` sprint.
  - **Sekiro-stílus**: `RMB` = Parry/Block, `LMB` = könnyű, `F` = erős, `Space` = kitérés/roulade, `Shift` = sprint.
  - **Eredeti**: visszaállítja a játék alap kiosztását.
- **Input Buffer (alap 240 ms)**: hitstop vagy hurt közben lenyomott roulade/ütés/parry/gyógyítás nem veszik el.
- **Impact & Game Feel**: skálázott hitstop (ütés-fagyasztás), kamera rázkódás + FOV lökés + finom dőlés (Dutch tilt), impact frame villanás (kill/exec/parry/brutális találat), radial impact gyűrű, irányított vörös fájdalom-vignette, chromatic aberration + desaturation shock nagy kapott ütéseknél, alacsony HP szívverés (<30% HP), mélyített SFX rétegezés, felerősített sebzésszámok és asztali gamepad rezgés.

Alkalmazás / visszaállítás:

```powershell
npm run mod:apply
npm run mod:revert
```

## Mappaszerkezet

- `server.js` — Függőségmentes HTTP + Range + RFC 6455 WebSocket + Account + Telemetry szerver
- `start.bat` — Gyorsindító Windowsra
- `package.json` — Alap metaadatok és npm scriptek (`npm start`, `npm run start:cache`)
- `public/` — Letöltött játékfájlok, 3D modellek, hangok, textúrák, videók és offline-ra módosított kliens modulok (a `.gitignore`-ban ki van hagyva a ~322 MB-os méret és a külső licencek miatt)
- `data/` — Helyi fiók- és mentésadatok (futás közben jön létre, a `.gitignore`-ban ki van hagyva)

## Git-konvenciók

- A `main` ág az alapértelmezett.
- A `.gitignore` kizárja a `public/`, `data/`, `node_modules/`, napló-, ideiglenes-, OS- és IDE-fájlokat.
- A `.gitattributes` és `.editorconfig` egységes UTF-8 kódolást és sorvégeket állít be (`LF` a kódnak/doksinak, `CRLF` a `.bat` fájloknak).
- Commit-üzenetekhez ajánlott a rövid, leíró Conventional Commits forma (pl. `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`).

## Megjegyzés

Ez a repository csak a saját helyi szerverkódot és konfigurációs fájlokat tárolja. A `public/` mappába letöltött játékfájlok a készítő tulajdonát képezik (személyes offline használatra letöltve).

