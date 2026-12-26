// Navngitte plasser i lokalet der en stil kan sette pynt. Mål i meter:
// x fra salongen (vest, -15) til låvedøra (øst, +15), z fra nord (-5) til sør (+5), y opp fra gulvet.
// En plass kan ha flere punkter. Da settes pynten på hvert av dem.
import { ROOM } from './config.js';

export const PLACES = {
  // Melkespannene på hver side av låvedøra
  churns: [{ x: ROOM.length / 2 - 0.7, z: -1.9 }, { x: ROOM.length / 2 - 0.7, z: 1.9 }],
  // Stativet med snorer og klyper, rett innenfor inngangen
  stand: [{ x: 8.6, z: -2.6 }],
  // Bardisken: enden mot inngangen, plassen ved siden av, og to punkter lenger inn på disken
  barEnd: [{ x: 5.25, y: 1.09, z: 2.95 }],
  barMenu: [{ x: 4.7, y: 1.09, z: 2.93 }],
  barTop: [{ x: 4.25, y: 1.09, z: 3.0 }, { x: 3.2, y: 1.09, z: 3.0 }],
  // Under mønet, mot loungen
  loungeCeiling: [{ x: -7.5, y: 3.55, z: 0 }, { x: -10.5, y: 3.55, z: 0 }],
  // Scenen: hjørnene på gulvet foran trinnene, og midt på scenegulvet
  stageFront: [{ x: -3.8, z: 2.0 }, { x: -0.5, z: 2.0 }],
  stage: [{ x: -2.15, y: 0.45, z: 3.9 }],
};
