// Stilen «Hvitt og grønt», laget etter bildene gården har delt fra tidligere bryllup.
// Prisene er fra ikea.com/no, sjekket 25.12.2026.
const IKEA = 'https://www.ikea.com/no/no/p/';

export default {
  name: 'Hvitt og grønt',
  about: 'Laget etter bildene gården har delt fra tidligere bryllup: høye hvite lys i glasstaker, små vaser med blomster, grønne servietter, grønt i taket og hortensia i melkespannene.',
  // På bordene: farge på serviettene, og pyntebitene som står på hvert bord.
  table: { napkin: '#7d9479', pieces: ['candles', 'vases'] },
  // Ellers i lokalet: hvilken pyntebit som står på hvilken plass.
  room: [
    { piece: 'hydrangeas', at: 'churns' },
    { piece: 'sheet', at: 'stand' },
    { piece: 'sign', at: 'barEnd' },
    { piece: 'menu', at: 'barMenu' },
    { piece: 'flowerVase', at: 'barTop' },
    { piece: 'hangingGreen', at: 'loungeCeiling' },
  ],
  // Det som må skaffes. Antall: perTable = [rundt bord, langbord 5,4 m, langbord 7,2 m],
  // perSeat = per plass, qty = fast antall.
  added: [
    { area: 'tables', name: 'Høye hvite kronelys', perTable: [3, 6, 9], product: 'JUBLA lys, hvit, 35 cm, 8 stk. (IKEA)', price: 79, pack: 8, url: IKEA + 'jubla-lys-uparfymert-hvit-40154401/', search: 'kronelys hvit 35 cm' },
    { area: 'tables', name: 'Lysestaker i glass', perTable: [3, 6, 9], product: 'FINSMAK lysestake, klart glass, 4 cm (IKEA)', price: 9, pack: 1, url: IKEA + 'finsmak-lysestake-klart-glass-80630774/', search: 'lysestake glass kronelys' },
    { area: 'tables', name: 'Små vaser', perTable: [3, 6, 9], product: 'GRÅSPARV vase, klart glass, 10 cm (IKEA)', price: 12, pack: 1, url: IKEA + 'grasparv-vase-klart-glass-20639782/', search: 'liten vase glass' },
    { area: 'tables', name: 'Blomster til vasene', perTable: [3, 6, 9], product: 'Ferske blomster, kjøpes rett før bryllupet', price: null, pack: 1, url: null, search: 'snittblomster' },
    { area: 'tables', name: 'Grønne servietter', perSeat: true, product: 'FANTASTISK papirservietter, grønn, 40 × 40 cm, 50 stk. (IKEA)', price: 29, pack: 50, url: IKEA + 'fantastisk-servietter-gronn-30633280/', search: 'servietter grønn' },
    { area: 'entrance', name: 'Hortensia til melkespannene', qty: 10, product: 'Kunstig eller fersk hortensia, 5 stilker per spann', price: null, pack: 1, url: null, search: 'kunstig hortensia' },
    { area: 'entrance', name: 'Bordkart til stativet', qty: 1, product: 'Skrives ut selv og henges opp med klypene på stativet', price: null, pack: 1, url: null, search: null },
    { area: 'bar', name: 'BAR-skilt', qty: 1, product: 'Frittstående bokstaver i hvitt', price: null, pack: 1, url: null, search: 'bar skilt bokstaver' },
    { area: 'bar', name: 'Drinkmeny', qty: 1, product: 'Skrives ut selv', price: null, pack: 1, url: null, search: null },
    { area: 'bar', name: 'Blomster til baren', qty: 2, product: 'Ferske blomster i vase', price: null, pack: 1, url: null, search: 'snittblomster' },
    { area: 'lounge', name: 'Hengende grønt i taket', qty: 2, product: 'SMYCKA kunstig girlander, eukalyptus, 3 m (IKEA)', price: 89, pack: 1, url: IKEA + 'smycka-kunstig-girlander-inne-ute-eukalyptus-80606571/', search: 'kunstig hengende plante' },
  ],
};
