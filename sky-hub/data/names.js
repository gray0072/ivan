'use strict';

// Sky Hub — the parts the New game screen suggests an airport's name from (sim/mapgen.js `suggestName`), by country
// and site: made-up places that sound local, and the pattern. The 3-letter code for the boards comes from the place
// (`suggestCode`). Read by sim/mapgen.js and ui/newgame.js.
//
// pattern: '{capital}' and '{place}' are filled in; a site missing from `patterns` uses '{place}'.

const AIRPORT_NAMES = {
  se: {
    patterns: { capital: '{capital} {place}' },
    places: {
      capital: ['Norrvik', 'Ekeby', 'Sundby', 'Bergsta', 'Mälarö', 'Ulvsunda', 'Skogsta', 'Hammarby'],
      coast: ['Strandvik', 'Havsö', 'Klippby', 'Saltkärr', 'Fyrudden', 'Sandvik', 'Tångevik'],
      north: ['Fjällby', 'Älvsby', 'Myrheden', 'Renvik', 'Norrsjö', 'Tjärnheden', 'Snöberg']
    }
  },
  no: {
    patterns: { capital: '{capital} {place}' },
    places: {
      capital: ['Nordmoen', 'Skogvik', 'Lierby', 'Haugstad', 'Bjerke', 'Furuset', 'Sandmoen'],
      valley: ['Dalsnes', 'Fjellstad', 'Elvebakk', 'Brekke', 'Lidal', 'Skarvdal', 'Tindvoll'],
      north: ['Nordkapp', 'Vardøya', 'Laksnes', 'Kvitberg', 'Isfjord', 'Reinøy', 'Polarmo']
    }
  },
  fi: {
    patterns: { capital: '{capital}-{place}' },
    places: {
      capital: ['Vantaala', 'Koivula', 'Mäkelä', 'Järvenpää', 'Hakala', 'Kuusikko', 'Lahdela'],
      north: ['Revontuli', 'Tunturi', 'Poropää', 'Kaamos', 'Lumijärvi', 'Ounasjoki', 'Aapavaara']
    }
  },
  is: {
    patterns: { capital: '{capital} {place}' },
    places: {
      capital: ['Hraunvík', 'Sandgerði', 'Vogar', 'Grindanes', 'Reykjanes', 'Garðsvík'],
      island: ['Heimaey', 'Eyjanes', 'Klettsvík', 'Lundey', 'Hafnarey', 'Stórhöfði']
    }
  },
  es: {
    patterns: { capital: '{capital}-{place}' },
    places: {
      capital: ['Barajillas', 'Torrejón Alto', 'Valdemoro', 'Campollano', 'Getafe Norte', 'Alcobilla'],
      coast: ['Costa Blanca', 'Playa Dorada', 'Marbella Sur', 'Calarrocas', 'Puerto Sol', 'Almenara'],
      island: ['Sa Platja', 'Cala Blava', 'Son Mar', 'Es Pinar', 'Port d\'Illa', 'Santa Ponsa']
    }
  },
  gr: {
    patterns: { capital: '{capital} {place}' },
    places: {
      capital: ['Spata', 'Mesogeia', 'Elefsina', 'Markopoulo', 'Kropia', 'Ellinikon'],
      island: ['Kalimera', 'Aspronisi', 'Thalassa', 'Agia Marina', 'Kastri', 'Limenas']
    }
  }
};

// letters a code may take a place's letters to: å → A, þ → TH …
const CODE_LETTERS = {
  'å': 'a', 'ä': 'a', 'á': 'a', 'à': 'a', 'æ': 'a', 'ö': 'o', 'ø': 'o', 'ó': 'o', 'ò': 'o', 'é': 'e', 'è': 'e',
  'í': 'i', 'ì': 'i', 'ú': 'u', 'ù': 'u', 'ü': 'u', 'ý': 'y', 'ñ': 'n', 'ç': 'c', 'ð': 'd', 'þ': 'th'
};
