<div align="center">

<img src="icon.svg" alt="" width="96" height="96">

# Aeropilot

[![Spela online](https://img.shields.io/badge/▶_Spela_online-gray0072.github.io%2Fivan%2Fflight--simulator-1b4f8a?style=for-the-badge)](https://gray0072.github.io/ivan/flight-simulator/)

*[Read in English](README.md) · [Читать на русском](README_RU.md)*

<a href="https://gray0072.github.io/ivan/flight-simulator/"><img src="docs/showcase.gif" alt="Aeropilot i rörelse: från det första brevet till den stora stormen" width="800"></a>

</div>

Du är ny pilot på **Måsposten**, ett pyttelitet flygpostbolag på de fem Vindöarna med ett enda plan, den gula Tornsvalan. Då fyller Baron Puff himlen med sina ballonger, alla med hans eget ansikte på. Ett flygäventyr i förstapersonsvy i webbläsaren, för barn från ungefär 8 år och för vuxna som har tio minuter över.

## Så startar du

Öppna [index.html](index.html) i en webbläsare: inget bygge och ingen server behövs. Spelet går att installera på telefonen och fungerar utan nät.

## Styrning

| | Tangentbord | Telefon, surfplatta |
|---|---|---|
| Sväng, stig, sjunk | piltangenterna eller W A S D | tummen var som helst på vänstra halvan |
| Skjut | håll in mellanslag eller Ctrl | håll fingret på högra halvan |
| Turbo | håll in Shift | knappen med pilarna |
| Släpp, häll | E eller Enter | knappen som dyker upp när den behövs |
| Cockpit eller vy bakifrån | C | i pausen |
| Paus | Esc eller P | pausknappen |

Tornsvalan rätar upp sig själv när du släpper styrningen och saktar in själv före en landningsbana.

## Spelet

- **Äventyret: 12 uppdrag med något nytt att göra i varje.** Ringar och en första landning, bilder av ballonger, paket till gårdarna och till en färja i rörelse, ett race genom en snökanjon, en brand som släcks med havsvatten, drönare som stjäl posten, en natt mellan strålkastare, båtar vilse i dimman, en vulkan, en skolklass i en långsam ballong, ett 300 meter långt luftskepp och en stor storm.
- **Upp till tre stjärnor** per uppdrag: en för att klara det och en för vart och ett av de två målen.
- **Ändlös post:** från flygplats till flygplats mot klockan. Efter varje landning väljer du nästa brev: ett lugnt, eller ett vågat som ger mer betalt. Rekordet sparas för varje svårighetsgrad.
- **Dagens post:** en ny rutt varje dag, samma för alla. Lämna tre brev så får du ett nytt frimärke i albumet.
- **Fri flygning:** ingen klocka och inga fiender, men 15 gyllene fjädrar och en gåta till var och en.
- **Verkstaden:** för mynt får du bättre motor, turbotank, kanoner, pansar och sikte, och ny färg på planet.

## Svårighetsgrad

| | Lätt | Medel | Svår |
|---|---|---|---|
| Hjärtan | 6 | 4 | 3 |
| Hjälp vid landning och nära marken | full | viss | ingen |
| Hjälp med siktet | stor | normal | liten |
| Tidsgränser | längre | normala | kortare |
| Drönare | färre, skjuter mer sällan | normalt | fler, skjuter oftare |
| Efter en krasch | fortsätt från senaste kontrollpunkten, hur många gånger som helst | samma, två gånger | uppdraget börjar om |

## Inställningar

Svenska, engelska eller ryska (flaggorna på startskärmen), ljud av eller på och svårighetsgrad: allt sparas på den här enheten, precis som stjärnor och mynt.

## Teknik

Vanlig HTML, CSS och JavaScript utan byggsteg. Öarna ritas med [three.js](https://threejs.org/) (medföljer), och alla ljud och all musik skapas i webbläsaren med Web Audio API.
