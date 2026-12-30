'use strict';

// Vesper Drive — the Swedish texts, keyed by the English ones (core/i18n.js). Checked by tools/i18n-check.js. The words of the
// game: credits = krediter (kr), rewind = spola tillbaka, Board = Tavlan, Low Road = Låga vägen.

const TEXT_SV = {
  // the title, difficulty, settings
  "One city. A hundred drivers. One night a year.": "En stad. Hundra förare. En natt om året.",
  "Continue": "Fortsätt",
  "Day {n}": "Dag {n}", // context: the number of the day in the game
  "New game": "Nytt spel",
  "Settings": "Inställningar",
  "Difficulty": "Svårighet",
  "Easy": "Lätt",
  "Medium": "Medel", // context: the difficulty
  "Hard": "Svår",
  "Help with steering and braking, calmer rivals, 5 rewinds": "Hjälp med styrning och broms, lugnare rivaler, 5 tillbakaspolningar",
  "Light help, 2 rewinds": "Lite hjälp, 2 tillbakaspolningar",
  "No help, faster rivals, no rewind": "Ingen hjälp, snabbare rivaler, ingen tillbakaspolning",
  "Sound": "Ljud",
  "Music": "Musik",
  "On": "På", // context: a switch
  "Off": "Av", // context: a switch
  "Start again? The game of day {n} will be lost.": "Börja om? Spelet från dag {n} går förlorat.",
  "Start again": "Börja om",
  "Cancel": "Avbryt",
  "Back": "Tillbaka",
  "Picture quality": "Bildkvalitet",
  "Auto": "Auto", // context: the game chooses the quality
  "Low": "Låg", // context: picture quality
  "Middle": "Medel", // context: picture quality
  "High": "Hög", // context: picture quality
  "Auto follows the speed of the device": "Auto följer enhetens hastighet",
  "Gears": "Växlar",
  "Automatic": "Automat", // context: the gearbox
  "Manual": "Manuell", // context: the gearbox
  "E and Q on the keyboard, RB and LB on a gamepad": "E och Q på tangentbordet, RB och LB på handkontrollen",
  "Automatic gas": "Automatisk gas", // context: the car accelerates by itself on a phone
  "The car pulls by itself, the right half is nitro": "Bilen kör själv, höger halva är nitro",
  "The right half is gas, nitro has its own button": "Höger halva är gas, nitro har en egen knapp",
  // the pause and the controls
  "Pause": "Paus",
  "Start the race again": "Starta om loppet",
  "Leave the race": "Lämna loppet",
  "To the title screen": "Till startskärmen",
  "Controls": "Kontroller",
  "Keyboard": "tangentbord",
  "Gamepad": "handkontroll",
  "Touch": "pekskärm", // context: the kind of controls
  "Space": "Mellanslag", // context: the key
  "Drive": "Köra",
  "Handbrake": "Handbroms",
  "Nitro": "Nitro",
  "Gear up, down": "Växla upp, ner",
  "Go in, take part": "Gå in, delta",
  "Rewind": "Spola tillbaka",
  "Camera": "Kamera",
  "Map": "Karta",
  "Horn": "Tuta",
  "Gas, brake": "Gas, broms",
  "Left stick": "Vänster spak",
  "Steering": "Styrning",
  "Left half": "Vänster halva", // context: of the screen
  "Right half": "Höger halva", // context: of the screen
  "Put a thumb down and slide: steering": "Sätt tummen och dra i sidled: styrning",
  "Hold: nitro. The gas is automatic": "Håll: nitro. Gasen är automatisk",
  "Hold: gas": "Håll: gas",
  "Brake, reverse": "Broms, back",
  "Handbrake: hold it in a bend to slide": "Handbroms: håll i en kurva för att sladda",
  // the HUD
  "km/h": "km/h",
  "km": "km",
  "m": "m", // context: metres
  "h": "h", // context: hours
  "M": "M", // context: millions
  "cr": "kr", // context: credits, the money of the city
  "N": "N", // context: north on the map
  "Low Road open": "Låga vägen öppen", // context: the road over the harbour floor, dry at low tide
  "Low Road under water": "Låga vägen under vatten",
  "Lap": "Varv",
  "Time": "Tid",
  "Drift": "Sladd", // context: the label of the score
  "drift": "sladd", // context: after a number: +350 drift
  "Go!": "Kör!",
  "Lap {n}: {time}": "Varv {n}: {time}",
  "You found something!": "Du hittade något!",
  "Into the garage": "In i garaget",
  "Into the shop": "In i butiken",
  "Into the paint shop": "In i lackverkstaden",
  "Take part in the race": "Delta i loppet",
  "Look around": "Se dig omkring",
  "Fill up nitro": "Fyll på nitro",
  "Go in": "Gå in",
  "This door opens later": "Den här dörren öppnas senare",
  "The city wakes up …": "Staden vaknar …",
  "Drive to the garage by the river": "Kör till garaget vid floden", // context: the first goal
  "Turn the phone sideways": "Vrid telefonen på sidan",
  // the frame
  "Click this button with the mouse": "Klicka på knappen med musen",
  "Press again to confirm": "Tryck igen för att bekräfta",
  "Cheat: {what}": "Fusk: {what}",
  "This cheat does not work here": "Det här fusket fungerar inte här",
  "Skip": "Hoppa över",
  "Next": "Nästa",
  "Go on": "Vidare", // context: closes a talk
  // places and people
  "Glass Quarter": "Glaskvarteret",
  "Old Vesper": "Gamla Vesper",
  "Tern Harbour": "Tärnhamnen",
  "Lantern Hills": "Lykthöjderna",
  "Ironworks": "Järnverket",
  "Amber Coast": "Bärnstenskusten",
  "Mira Solberg": "Mira Solberg",
  "Noor Adair": "Noor Adair",
  "Iris Vane": "Iris Vane",
  "Tomas Quill": "Tomas Quill",
  "Juno Kask": "Juno Kask",
  "Elio Marsh": "Elio Marsh",
  "Berta Flint": "Berta Flint",
  "Sunny Rask": "Sunny Rask",
  "Pelle": "Pelle",
  "Viggo's last apprentice": "Viggos sista lärling",
  "number 1 of the Board": "etta på Tavlan", // context: the Board: the city's table of 100 racers
  "leader of the Glass Quarter": "ledare i Glaskvarteret",
  "leader of Old Vesper": "ledare i Gamla Vesper",
  "leader of Tern Harbour": "ledare i Tärnhamnen",
  "leader of Lantern Hills": "ledare på Lykthöjderna",
  "leader of the Ironworks": "ledare vid Järnverket",
  "leader of the Amber Coast": "ledare på Bärnstenskusten",
  "the voice of Dusk FM": "rösten i Skymning FM"
};
