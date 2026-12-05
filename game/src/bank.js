// bank.js — the vault's guaranteed solutions, grouped by tier.
//
// Each entry names one word the player can always build, the steal plan
// the thief announces for it, the survivor(s) that plan leaves behind,
// three decoy letters for the rack, and the round's clue. The clue is
// the second lock on the vault: the FINAL survivor must not only be a
// real word, it must be one of the entry's accepted answers — a word
// that means what the clue says. The bank's own final survivor is
// always the first accepted answer; one or two synonyms ride along so
// a clever player can beat the bank's solution with a different word
// whose survivor still fits the clue. Every entry here is verified
// against the wordlist by the local test script before release.
//
// Positions are 1-based. A chain's second stage indexes into the first
// survivor, and the clue judges the last survivor standing. Rounds map
// to tiers: 1-3 steal one letter, 4-6 steal two, 7-8 chain one steal
// into another, 9-10 steal two then chain one more.

export const BANK = {
  // Tier 1 — one letter stolen (rounds 1-3).
  1: [
    { word: 'START', plan: [[1]], survivors: ['TART'], decoys: 'EON', clue: 'a small pie', answers: ['TART'] },
    { word: 'PLANE', plan: [[1]], survivors: ['LANE'], decoys: 'STI', clue: 'a narrow road', answers: ['LANE', 'PATH'] },
    { word: 'HEART', plan: [[5]], survivors: ['HEAR'], decoys: 'ONS', clue: 'to listen', answers: ['HEAR'] },
    { word: 'PLANT', plan: [[5]], survivors: ['PLAN'], decoys: 'EIR', clue: 'a scheme or map', answers: ['PLAN', 'PLOT'] },
    { word: 'BEAST', plan: [[1]], survivors: ['EAST'], decoys: 'ORL', clue: 'where the sun rises', answers: ['EAST'] },
    { word: 'CHAIR', plan: [[1]], survivors: ['HAIR'], decoys: 'EST', clue: 'it grows on your head', answers: ['HAIR'] },
    { word: 'WHEAT', plan: [[1]], survivors: ['HEAT'], decoys: 'ONS', clue: 'warmth', answers: ['HEAT', 'WARM'] },
    { word: 'STONE', plan: [[1]], survivors: ['TONE'], decoys: 'AIR', clue: 'a musical sound', answers: ['TONE', 'NOTE'] },
    { word: 'GLASS', plan: [[1]], survivors: ['LASS'], decoys: 'ETO', clue: 'a young lady', answers: ['LASS', 'GIRL'] },
    { word: 'TRAIN', plan: [[1]], survivors: ['RAIN'], decoys: 'EOS', clue: 'water falling from clouds', answers: ['RAIN'] },
    { word: 'COAST', plan: [[3]], survivors: ['COST'], decoys: 'EIN', clue: 'the price you pay', answers: ['COST'] },
    { word: 'BEAST', plan: [[3]], survivors: ['BEST'], decoys: 'ORL', clue: 'better than all the rest', answers: ['BEST'] },
    { word: 'HEART', plan: [[2]], survivors: ['HART'], decoys: 'ONS', clue: 'a male deer', answers: ['HART'] },
    { word: 'PLANE', plan: [[2]], survivors: ['PANE'], decoys: 'STI', clue: 'a sheet of window glass', answers: ['PANE'] },
    { word: 'COAST', plan: [[2]], survivors: ['CAST'], decoys: 'EIN', clue: 'to throw; the actors in a play', answers: ['CAST', 'TOSS'] },
  ],

  // Tier 2 — two letters stolen at once (rounds 4-6).
  2: [
    { word: 'START', plan: [[1, 5]], survivors: ['TAR'], decoys: 'EON', clue: 'black sticky road stuff', answers: ['TAR'] },
    { word: 'HEART', plan: [[1, 5]], survivors: ['EAR'], decoys: 'ONS', clue: 'you hear with it', answers: ['EAR'] },
    { word: 'COAST', plan: [[2, 4]], survivors: ['CAT'], decoys: 'EIN', clue: 'a pet that meows', answers: ['CAT'] },
    { word: 'TRAIN', plan: [[1, 4]], survivors: ['RAN'], decoys: 'EOS', clue: 'moved fast on foot', answers: ['RAN'] },
    { word: 'PLANT', plan: [[2, 5]], survivors: ['PAN'], decoys: 'EIR', clue: 'you fry eggs in it', answers: ['PAN'] },
    { word: 'STONE', plan: [[1, 5]], survivors: ['TON'], decoys: 'AIR', clue: 'a heavy unit of weight', answers: ['TON'] },
    { word: 'BRAIN', plan: [[1, 4]], survivors: ['RAN'], decoys: 'EST', clue: 'moved fast on foot', answers: ['RAN'] },
    { word: 'GLASS', plan: [[2, 5]], survivors: ['GAS'], decoys: 'ETO', clue: 'fuel vapour; petrol in the US', answers: ['GAS'] },
    { word: 'CHAIR', plan: [[2, 4]], survivors: ['CAR'], decoys: 'EST', clue: 'a vehicle with four wheels', answers: ['CAR', 'AUTO'] },
    { word: 'WHEAT', plan: [[1, 3]], survivors: ['HAT'], decoys: 'ONS', clue: 'worn on the head', answers: ['HAT', 'CAP'] },
    { word: 'HEART', plan: [[2, 4]], survivors: ['HAT'], decoys: 'ONS', clue: 'worn on the head', answers: ['HAT', 'CAP'] },
    { word: 'BEAST', plan: [[2, 4]], survivors: ['BAT'], decoys: 'ORL', clue: 'a flying mammal; a club for hitting balls', answers: ['BAT'] },
    { word: 'PLANE', plan: [[2, 5]], survivors: ['PAN'], decoys: 'STI', clue: 'you fry eggs in it', answers: ['PAN'] },
    { word: 'TRAIN', plan: [[2, 3]], survivors: ['TIN'], decoys: 'EOS', clue: 'a metal container', answers: ['TIN', 'CAN'] },
    { word: 'STONE', plan: [[1, 2]], survivors: ['ONE'], decoys: 'AIR', clue: 'the first number', answers: ['ONE'] },
    { word: 'COAST', plan: [[1, 4]], survivors: ['OAT'], decoys: 'EIN', clue: 'a cereal grain', answers: ['OAT'] },
  ],

  // Tier 3 — a chain: steal one, then steal one from the survivor (rounds 7-8).
  // The clue judges the second survivor.
  3: [
    { word: 'START', plan: [[1], [1]], survivors: ['TART', 'ART'], decoys: 'EON', clue: 'paintings and sculpture', answers: ['ART'] },
    { word: 'PLANT', plan: [[5], [2]], survivors: ['PLAN', 'PAN'], decoys: 'EIR', clue: 'you fry eggs in it', answers: ['PAN'] },
    { word: 'HEART', plan: [[5], [1]], survivors: ['HEAR', 'EAR'], decoys: 'ONS', clue: 'you hear with it', answers: ['EAR'] },
    { word: 'BEAST', plan: [[1], [3]], survivors: ['EAST', 'EAT'], decoys: 'ORL', clue: 'to consume food', answers: ['EAT', 'DINE'] },
    { word: 'COAST', plan: [[2], [3]], survivors: ['CAST', 'CAT'], decoys: 'EIN', clue: 'a pet that meows', answers: ['CAT'] },
    { word: 'STONE', plan: [[1], [1]], survivors: ['TONE', 'ONE'], decoys: 'AIR', clue: 'the first number', answers: ['ONE'] },
    { word: 'TRAIN', plan: [[1], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOS', clue: 'moved fast on foot', answers: ['RAN'] },
    { word: 'CHAIR', plan: [[1], [1]], survivors: ['HAIR', 'AIR'], decoys: 'EST', clue: 'the gas we breathe', answers: ['AIR'] },
    { word: 'PLANET', plan: [[6], [1]], survivors: ['PLANE', 'LANE'], decoys: 'SIR', clue: 'a narrow road', answers: ['LANE', 'PATH'] },
    { word: 'WHEAT', plan: [[1], [2]], survivors: ['HEAT', 'HAT'], decoys: 'ONS', clue: 'worn on the head', answers: ['HAT', 'CAP'] },
    { word: 'STONE', plan: [[1], [4]], survivors: ['TONE', 'TON'], decoys: 'AIR', clue: 'a heavy unit of weight', answers: ['TON'] },
    { word: 'BRAIN', plan: [[1], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EST', clue: 'moved fast on foot', answers: ['RAN'] },
  ],

  // Tier 4 — steal two, then chain one more from the survivor (rounds 9-10).
  // The clue judges the second survivor.
  4: [
    { word: 'STARTS', plan: [[1, 6], [1]], survivors: ['TART', 'ART'], decoys: 'EON', clue: 'paintings and sculpture', answers: ['ART'] },
    { word: 'COASTS', plan: [[1, 6], [3]], survivors: ['OAST', 'OAT'], decoys: 'EIN', clue: 'a cereal grain', answers: ['OAT'] },
    { word: 'STRAIN', plan: [[1, 2], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOE', clue: 'moved fast on foot', answers: ['RAN'] },
    { word: 'HEARTS', plan: [[5, 6], [1]], survivors: ['HEAR', 'EAR'], decoys: 'ONS', clue: 'you hear with it', answers: ['EAR'] },
    { word: 'PLANTS', plan: [[5, 6], [2]], survivors: ['PLAN', 'PAN'], decoys: 'EIR', clue: 'you fry eggs in it', answers: ['PAN'] },
    { word: 'TRAINS', plan: [[1, 6], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EOE', clue: 'moved fast on foot', answers: ['RAN'] },
    { word: 'CHAIRS', plan: [[1, 6], [1]], survivors: ['HAIR', 'AIR'], decoys: 'EST', clue: 'the gas we breathe', answers: ['AIR'] },
    { word: 'BEASTS', plan: [[1, 6], [3]], survivors: ['EAST', 'EAT'], decoys: 'ORL', clue: 'to consume food', answers: ['EAT', 'DINE'] },
    { word: 'STONES', plan: [[1, 6], [1]], survivors: ['TONE', 'ONE'], decoys: 'AIR', clue: 'the first number', answers: ['ONE'] },
    { word: 'PLANETS', plan: [[6, 7], [1]], survivors: ['PLANE', 'LANE'], decoys: 'SIR', clue: 'a narrow road', answers: ['LANE', 'PATH'] },
    { word: 'GLASSES', plan: [[6, 7], [1]], survivors: ['GLASS', 'LASS'], decoys: 'ETO', clue: 'a young lady', answers: ['LASS', 'GIRL'] },
    { word: 'BRAINS', plan: [[1, 6], [3]], survivors: ['RAIN', 'RAN'], decoys: 'EST', clue: 'moved fast on foot', answers: ['RAN'] },
  ],
};

export function tierForRound(round) {
  if (round <= 3) return 1;
  if (round <= 6) return 2;
  if (round <= 8) return 3;
  return 4;
}
