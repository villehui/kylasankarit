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

## Jos peli sulkeutuu vahingossa

- Peli lopetetaan tauon kautta: ⏸ → **🚪 Lopeta peli**. Tämä toimii myös, kun peli on asennettu puhelimeen sovelluksena.
- Pelin aikana takaisin-ele ei sulje peliä heti, vaan peli kysyy ensin: *Lopetetaanko peli?*
- Pelin pyörittäjän puhelin (yksinpeli tai pelin luoja) tallentaa tilanteen muutaman sekunnin välein. Kun peli avataan uudelleen, valikossa näkyy **▶️ Jatka peliä**, ja peli jatkuu tauolla samasta kohdasta. Yhteispelissä yritetään saada sama koodi takaisin, jotta kaverit pääsevät mukaan entisellä koodilla.
- Liittyjän valikossa näkyy **🔌 Palaa peliin 1234**, joka vie suoraan takaisin omaan kylään. Jos yhteys vain katkeaa, peli yrittää yhdistää uudelleen itsestään.
- Tallennus säilyy 12 tuntia ja poistuu, kun peli päättyy voittoon tai häviöön.

## Puhelimen aloitusnäytölle

- **iPhone (Safari):** avaa peli → Jaa-painike → *Lisää Koti-valikkoon*.
- **Android (Chrome):** avaa peli → ⋮-valikko → *Lisää aloitusnäytölle* tai *Asenna sovellus*.

Family Linkissä sivun voi tarvittaessa merkitä aina sallituksi samalla tavalla kuin Kiekkokeskuksen.

## Hyvä tietää

- Puhelimet yhdistetään toisiinsa suoraan (WebRTC). Toisensa ne löytävät PeerJS:n ilmaisen välityspalvelimen kautta. Jos yhdistäminen joskus takkuaa, syy on yleensä siellä: kokeile hetken päästä uudelleen.
- Peli toimii parhaiten, kun kaikki ovat samassa kotiverkossa.
- **Vaikeustasot** valitaan aloitusvalikosta:
  - 😊 **Helppo:** ensimmäinen rosvohyökkäys 6 minuutin kohdalla, sitten 3 minuutin välein. Keräys ja koulutus ovat nopeampia.
  - 😎 **Normaali:** ensimmäinen hyökkäys 4 minuutin kohdalla, sitten 2,5 minuutin välein.
  - 🔥 **Vaikea:** ensimmäinen hyökkäys 3 minuutin kohdalla, sitten 2 minuutin välein. Aallot ovat isompia, rosvojousimiehet ja -ratsastajat tulevat aikaisemmin, leirit kestävät enemmän ja aloitustavaraa on vähemmän.
- **Kartat:** 🌲 Metsämaa (paljon metsää), 🏞️ Järvimaa (järviä ja siltoja), 🌼 Niittymaa (avara, enemmän kultaa ja marjoja) ja ❄️ Talvimaa (luminen metsä). 🎲 Arvonta valitsee kartan sattumanvaraisesti. Jokainen peli arpoo kartan yksityiskohdat uudestaan.
- **Aita ja portti (viikinkipaalutus):** valitse kyläläinen → Aita → napauta aidan alku ja loppu → ✅ (5 puuta / osa, enintään 20 osaa kerralla). Paalutus liittyy viereisiin aitoihin, portteihin, torneihin ja muihin rakennuksiin. Rosvot joutuvat kiertämään sen tai rikkomaan sen. Portti (40 puuta) on kahden ruudun levyinen porttitorni, jonka voi rakentaa valmiin aidan päälle: se korvaa aidan osat ja kääntyy aidan suuntaiseksi (↻ kääntää käsin). Portista pääsevät vain omat ja kavereiden hahmot.
- **Pelityypit:** ⚡ *Pikapeli* on pieni kartta, jossa rosvoleirit ovat oikealla ylhäällä ja yläpalkin laskuri kertoo seuraavan hyökkäyksen. 🗺️ *Seikkailu* on noin kolme kertaa isompi kartta: kylät ja 4 rosvoleiriä ovat satunnaisissa paikoissa, leirit näkyvät vasta kun ne löydetään, ja hyökkäykset tulevat ilman ennakkovaroitusta (ensimmäinen noin 10 minuutin kohdalla, isompina ja harvemmin). Kun rosvoja tulee näkyviin, peli kertoo suunnan. Sotilaiden **🔭 Tiedustele** lähettää ne tutkimaan karttaa itsestään, kunnes niille antaa uuden käskyn.
- **Purkaminen:** napauta omaa rakennusta tai aitaa → 🪓 Pura. Valmiista saa puolet hinnasta takaisin (aidasta 2 puuta), keskeneräisestä kaiken. Aidalle on myös **🪓 Koko rivi**, ja isot rakennukset kysyvät vielä varmistuksen.
- **Lisää kyläläisiä:** kyläläisnapin pitkä painallus kouluttaa viisi kerralla. Kylätaloja voi rakentaa lisää (250 puuta + 100 kultaa), ja Koti-nappi kiertää niiden välillä.
- **Korjaaminen:** rosvojen rikkoman rakennuksen voi korjata valitsemalla kyläläisen ja napauttamalla rakennusta. Yksi puu korjaa 10 kestopistettä.

## Grafiikka ja äänet

- Grafiikka on piirretty koodilla: valo ja varjot, heiluvat puut, kimmeltävä vesi, savuavat piiput sekä pilvien varjot ja lintuparvet.
- Musiikki syntyy pelissä Web Audiolla, eikä äänitiedostoja tarvita. Kylässä soi rauhallinen *Kylän aamu* (luuttu, huilu ja luonnon äänet). Kun rosvoja näkyy, kuuluu torvimerkki ja *Rumpujen kutsu* alkaa. Kun taistelu on ohi, musiikki palaa kylämusiikkiin.
- Yläpalkin äänipainike vaihtaa tilaa: 🎵 musiikki ja äänet → 🔊 vain äänitehosteet → 🔇 hiljaa. Valinta muistetaan.

## Tiedostot

| Tiedosto | Mitä se on |
|---|---|
| `index.html` | Valmis peli yhtenä tiedostona. Tämän GitHub Pages julkaisee. |
| `src/` | Pelin lähdekoodi: `sim.js` (pelilogiikka), `draw.js` (grafiikka), `music.js` (musiikki ja äänet), `main.js` (ohjaus, valikot ja verkko), `index.html` (pohja ja tyylit). |
| `vendor/peerjs.min.js` | PeerJS-kirjasto (MIT-lisenssi), joka upotetaan peliin. |
| `build.py` | Kokoaa `src/`-kansion tiedostot uudeksi `index.html`:ksi: `python3 build.py`. |
| `manifest.webmanifest`, `icons/` | Asetukset ja kuvakkeet, joiden avulla peli asentuu puhelimeen kuin sovellus. |
