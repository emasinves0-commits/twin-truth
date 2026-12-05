// bank.js — the vault's guaranteed solutions, grouped by tier.
//
// Each entry names one word the player can always build, the steal plan
// the thief announces for it, the survivor(s) that plan leaves behind,
// and three decoy letters for the rack. The bank is a floor, not a cage:
// validateChain accepts ANY pair of real words the player finds, so a
// clever player can beat the bank's own solution. Every entry here is
// verified against the wordlist by the local test script before release.
//
// Positions are 1-based. A chain's second stage indexes into the first
// survivor. Rounds map to tiers: 1-3 steal one letter, 4-6 steal two,
// 7-8 chain one steal into another, 9-10 steal two then chain one more.

export const BANK = {
  // Tier 1 — one letter stolen (rounds 1-3).
  1: [
    { word: 'START', plan: [[1]], survivors: ['TART'], decoys: 'EON' },
    { word: 'PLANE', plan: [[1]], survivors: ['LANE'], decoys: 'STI' },
    { word: 'HEART', plan: [[5]], survivors: ['HEAR'], decoys: 'ONS' },
    { word: 'PLANT', plan: [[5]], survivors: ['PLAN'], decoys: 'EIR' },
    { word: 'BEAST', plan: [[1]], survivors: ['EAST'], decoys: 'ORL' },
    { word: 'CHAIR', plan: [[1]], survivors: ['HAIR'], decoys: 'EST' },
    { word: 'WHEAT', plan: [[1]], survivors: ['HEAT'], decoys: 'ONS' },
    { word: 'STONE', plan: [[1]], survivors: ['TONE'], decoys: 'AIR' },
    { word: 'GLASS', plan: [[1]], survivors: ['LASS'], decoys: 'ETO' },
    { word: 'TRAIN', plan: [[1]], survivors: ['RAIN'], decoys: 'EOS' },
    { word: 'COAST', plan: [[3]], survivors: ['COST'], decoys: 'EIN' },
    { word: 'BEAST', plan: [[3]], survivors: ['BEST'], decoys: 'ORL' },
    { word: 'HEART', plan: [[2]], survivors: ['HART'], decoys: 'ONS' },
    { word: 'PLANE', plan: [[2]], survivors: ['PANE'], decoys: 'STI' },
    { word: 'COAST', plan: [[2]], survivors: ['CAST'], decoys: 'EIN' },
  ],

  // Tier 2 — two letters stolen at once (rounds 4-6).
  2: [
    { word: 'START', plan: [[1, 5]], survivors: ['TAR'], decoys: 'EON' },
    { word: 'HEART', plan: [[1, 5]], survivors: ['EAR'], decoys: 'ONS' },
    { word: 'COAST', plan: [[2, 4]], survivors: ['CAT'], decoys: 'EIN' },
    { word: 'TRAIN', plan: [[1, 4]], survivors: ['RAN'], decoys: 'EOS' },
    { word: 'PLANT', plan: [[2, 5]], survivors: ['PAN'], decoys: 'EIR' },
    { word: 'STONE', plan: [[1, 5]], survivors: ['TON'], decoys: 'AIR' },
    { word: 'BRAIN', plan: [[1, 4]], survivors: ['RAN'], decoys: 'EST' },
    { word: 'GLASS', plan: [[2, 5]], survivors: ['GAS'], decoys: 'ETO' },
    { word: 'CHAIR', plan: [[2, 4]], survivors: ['CAR'], decoys: 'EST' },
    { word: 'WHEAT', plan: [[1, 3]], survivors: ['HAT'], decoys: 'ONS' },
    { word: 'HEART', plan: [[2, 4]], survivors: ['HAT'], decoys: 'ONS' },
    { word: 'BEAST', plan: [[2, 4]], survivors: ['BAT'], decoys: 'ORL' },
    { word: 'PLANE', plan: [[2, 5]], survivors: ['PAN'], decoys: 'STI' },
    { word: 'TRAIN', plan: [[2, 3]], survivors: ['TIN'], decoys: 'EOS' },
    { word: 'STONE', plan: [[1, 2]], survivors: ['ONE'], decoys: 'AIR' },
    { word: 'COAST', plan: [[1, 4]], survivors: ['OAT'], decoys: 'EIN' },
  ],

  // Tier 3 — a chain: steal one, then steal one from the survivor (rounds 7-8).
  3: [
    { word: 'START', plan: [[1], [1]], survivors: ['TART', 'ART'], decoys: 'EON' },
    { word: 'PLANT', plan: [[5], [2]], survivors: ['PLAN', 'PAN'], decoys: 'EIR' },
    { word: 'HEART', plan: [[5], [1]], survivors: ['HEAR', 'EAR'], decoys: 'ONS' },
    { word: 'BEAST', plan: [[1], [3]], survivors: ['EAST', 'EAT'], decoys: 'ORL' },
    { word: 'COAST', plan: [[2], [3]], survivors: ['CAST', 'CAT'], decoys: 'EIN' },
    { word: 'STONE', plan: [[1], [1]], survivors: ['TONE', 'ONE'], decoys: 'AIR' },
    { word: 'TRAIN', plan: [[1], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOS' },
    { word: 'CHAIR', plan: [[1], [1]], survivors: ['HAIR', 'AIR'], decoys: 'EST' },
    { word: 'PLANET', plan: [[6], [1]], survivors: ['PLANE', 'LANE'], decoys: 'SIR' },
    { word: 'WHEAT', plan: [[1], [2]], survivors: ['HEAT', 'HAT'], decoys: 'ONS' },
    { word: 'STONE', plan: [[1], [4]], survivors: ['TONE', 'TON'], decoys: 'AIR' },
    { word: 'BRAIN', plan: [[1], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EST' },
  ],

  // Tier 4 — steal two, then chain one more from the survivor (rounds 9-10).
  4: [
    { word: 'STARTS', plan: [[1, 6], [1]], survivors: ['TART', 'ART'], decoys: 'EON' },
    { word: 'COASTS', plan: [[1, 6], [3]], survivors: ['OAST', 'OAT'], decoys: 'EIN' },
    { word: 'STRAIN', plan: [[1, 2], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOE' },
    { word: 'HEARTS', plan: [[5, 6], [1]], survivors: ['HEAR', 'EAR'], decoys: 'ONS' },
    { word: 'PLANTS', plan: [[5, 6], [2]], survivors: ['PLAN', 'PAN'], decoys: 'EIR' },
    { word: 'TRAINS', plan: [[1, 6], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOE' },
    { word: 'CHAIRS', plan: [[1, 6], [1]], survivors: ['HAIR', 'AIR'], decoys: 'EST' },
    { word: 'BEASTS', plan: [[1, 6], [3]], survivors: ['EAST', 'EAT'], decoys: 'ORL' },
    { word: 'STONES', plan: [[1, 6], [1]], survivors: ['TONE', 'ONE'], decoys: 'AIR' },
    { word: 'PLANETS', plan: [[6, 7], [1]], survivors: ['PLANE', 'LANE'], decoys: 'SIR' },
    { word: 'GLASSES', plan: [[6, 7], [1]], survivors: ['GLASS', 'LASS'], decoys: 'ETO' },
    { word: 'BRAINS', plan: [[1, 6], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EST' },
  ],
};

export function tierForRound(round) {
  if (round <= 3) return 1;
  if (round <= 6) return 2;
  if (round <= 8) return 3;
  return 4;
}
