# Kyläsankarit 🏰

Selaimessa toimiva yhteistyöstrategiapeli 1–4 pelaajalle. Pelaajat rakentavat vierekkäiset kylät, keräävät puuta, ruokaa ja kultaa ja kouluttavat sotilaita. Rosvot hyökkäävät vuorotellen jokaisen kylään. Peli voitetaan tuhoamalla rosvoleirit kartan oikeasta yläkulmasta.

> **Huom:** Kyseessä on harrastusprojekti: omaan käyttöön tehty testipeli. Peliä ei myydä, eikä sillä ole kaupallista tarkoitusta.

Peli: **https://villehui.github.io/kylasankarit/**

## Käyttöönotto (kerran, noin minuutti)

1. Valitse repossa **Settings → Pages**.
2. Valitse kohtaan **Source** vaihtoehto **Deploy from a branch**.
3. Valitse **Branch**-kohtaan `main` ja kansioksi `/ (root)`. Paina **Save**.
4. Odota noin minuutti ja avaa yllä oleva osoite. Osoite näkyy myös samalla Settings → Pages -sivulla.

Tämän jälkeen jokainen repoon tehty muutos päivittyy peliin automaattisesti noin minuutissa.

## Näin pelataan yhdessä

1. Kaikki avaavat pelin osoitteen omalla puhelimellaan.
2. Yksi painaa **🏰 Luo uusi peli** ja saa 4-numeroisen koodin.
3. Muut (1–3 kaveria) painavat **🔑 Liity kaverin peliin** ja kirjoittavat koodin.
4. Kun kaikki näkyvät listassa, pelin luoja painaa **▶️ Aloita peli**.

Pelin luoneen puhelimen näytön pitää pysyä päällä, koska peli pyörii siinä. Jos jonkun yhteys katkeaa, hän pääsee takaisin samaan kylään liittymällä samalla koodilla.

Yksin voi pelata painamalla **🎮 Pelaa yksin**.

## Puhelimen aloitusnäytölle

- **iPhone (Safari):** avaa peli → Jaa-painike → *Lisää Koti-valikkoon*.
- **Android (Chrome):** avaa peli → ⋮-valikko → *Lisää aloitusnäytölle* tai *Asenna sovellus*.

Family Linkissä sivun voi tarvittaessa merkitä aina sallituksi samalla tavalla kuin Kiekkokeskuksen.

## Hyvä tietää

- Puhelimet yhdistetään toisiinsa suoraan (WebRTC). Toisensa ne löytävät PeerJS:n ilmaisen välityspalvelimen kautta. Jos yhdistäminen joskus takkuaa, syy on yleensä siellä: kokeile hetken päästä uudelleen.
- Peli toimii parhaiten, kun kaikki ovat samassa kotiverkossa.
- Vaikeustaso valitaan aloitusvalikosta. Helpossa ensimmäinen rosvohyökkäys tulee 6 minuutin kohdalla, normaalissa 4 minuutin kohdalla.

## Tiedostot

| Tiedosto | Mitä se on |
|---|---|
| `index.html` | Valmis peli yhtenä tiedostona. Tämän GitHub Pages julkaisee. |
| `src/` | Pelin lähdekoodi: `sim.js` (pelilogiikka), `draw.js` (grafiikka), `main.js` (ohjaus, valikot ja verkko), `index.html` (pohja ja tyylit). |
| `vendor/peerjs.min.js` | PeerJS-kirjasto (MIT-lisenssi), joka upotetaan peliin. |
| `build.py` | Kokoaa `src/`-kansion tiedostot uudeksi `index.html`:ksi: `python3 build.py`. |
| `manifest.webmanifest`, `icons/` | Asetukset ja kuvakkeet, joiden avulla peli asentuu puhelimeen kuin sovellus. |
