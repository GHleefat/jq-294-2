import {
  Pet,
  PetSpecies,
  PetTemperament,
  ServiceType,
  SPECIES_DATA,
  TEMPERAMENT_DATA,
  SERVICE_DATA,
  PET_NAMES,
  Equipment,
  SkillId,
  SkillLevel,
  SKILL_DEFS,
} from "./petData";

const ALL_SPECIES: PetSpecies[] = [
  "orange_cat",
  "british_shorthair",
  "ragdoll",
  "siamese",
  "maine_coon",
  "corgi",
  "golden_retriever",
  "shiba",
  "poodle",
  "husky",
];

const TEMPERAMENTS: PetTemperament[] = ["gentle", "normal", "aggressive"];
const TEMPERAMENT_WEIGHTS = [0.3, 0.45, 0.25];

let petCounter = 0;

function weightedRandom(items: PetTemperament[], weights: number[]): PetTemperament {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function generateRandomPet(): Pet {
  petCounter++;
  const species = ALL_SPECIES[Math.floor(Math.random() * ALL_SPECIES.length)];
  const temperament = weightedRandom(TEMPERAMENTS, TEMPERAMENT_WEIGHTS);
  const speciesInfo = SPECIES_DATA[species];
  const names = PET_NAMES[species];
  const name = names[Math.floor(Math.random() * names.length)];
  const patienceBase = 60000 + Math.random() * 30000;
  const dirtyLevel = Math.floor(Math.random() * 3) + 1;

  return {
    id: `pet_${Date.now()}_${petCounter}`,
    species,
    name: `${name}`,
    emoji: speciesInfo.emoji,
    temperament,
    patienceMax: patienceBase,
    patienceCurrent: patienceBase,
    dirtyLevel,
    arrivedAt: Date.now(),
  };
}

export function calculateSatisfaction(patienceRatio: number): {
  satisfaction: "very_satisfied" | "satisfied" | "unsatisfied";
  reputationChange: number;
  label: string;
  emoji: string;
} {
  if (patienceRatio > 0.6) {
    return {
      satisfaction: "very_satisfied",
      reputationChange: 3,
      label: "非常满意",
      emoji: "😍",
    };
  }
  if (patienceRatio > 0.3) {
    return {
      satisfaction: "satisfied",
      reputationChange: 1,
      label: "满意",
      emoji: "😊",
    };
  }
  return {
    satisfaction: "unsatisfied",
    reputationChange: -2,
    label: "不满意",
    emoji: "😡",
  };
}

export function calculateServiceTime(
  serviceType: ServiceType,
  equipments: Equipment[],
  temperament?: PetTemperament,
  skills?: Record<SkillId, SkillLevel>,
): number {
  const base = SERVICE_DATA[serviceType].duration;
  let speedMultiplier = 1;

  for (const eq of equipments) {
    if (!eq.purchased) continue;
    if (eq.effectType === `speed_${serviceType}`) {
      speedMultiplier *= 0.7;
    }
  }

  if (temperament) {
    speedMultiplier *= TEMPERAMENT_DATA[temperament].serviceSpeedMultiplier;
  }

  if (skills) {
    const quickHandsLevel = skills.quick_hands?.current ?? 0;
    if (quickHandsLevel > 0) {
      const def = SKILL_DEFS.find((s) => s.id === "quick_hands")!;
      speedMultiplier *= 1 - def.effectPerLevel[quickHandsLevel - 1];
    }
  }

  return base * speedMultiplier;
}

export function calculateServicePrice(
  serviceType: ServiceType,
  skills?: Record<SkillId, SkillLevel>,
): number {
  let price = SERVICE_DATA[serviceType].price;

  if (skills) {
    const goldLevel = skills.gold_cashier?.current ?? 0;
    if (goldLevel > 0) {
      const def = SKILL_DEFS.find((s) => s.id === "gold_cashier")!;
      price = Math.round(price * (1 + def.effectPerLevel[goldLevel - 1]));
    }
  }

  return price;
}

export function getSpeciesInfo(species: PetSpecies) {
  return SPECIES_DATA[species];
}

export function getTemperamentMultiplier(temperament: PetTemperament): number {
  return TEMPERAMENT_DATA[temperament].multiplier;
}

export function getPatienceDecayRate(
  temperament: PetTemperament,
  skills?: Record<SkillId, SkillLevel>,
): number {
  let rate = TEMPERAMENT_DATA[temperament].multiplier;

  if (skills) {
    const patienceLevel = skills.patience_training?.current ?? 0;
    if (patienceLevel > 0) {
      const def = SKILL_DEFS.find((s) => s.id === "patience_training")!;
      rate *= 1 - def.effectPerLevel[patienceLevel - 1];
    }
  }

  return rate;
}

export function getBiteChance(
  temperament: PetTemperament,
  skills?: Record<SkillId, SkillLevel>,
): number {
  let chance = TEMPERAMENT_DATA[temperament].biteChance;

  if (skills && chance > 0) {
    const sootheLevel = skills.soothe_expert?.current ?? 0;
    if (sootheLevel > 0) {
      const def = SKILL_DEFS.find((s) => s.id === "soothe_expert")!;
      chance *= 1 - def.effectPerLevel[sootheLevel - 1];
    }
  }

  return chance;
}

export function shouldBite(
  temperament: PetTemperament,
  deltaMs: number,
  skills?: Record<SkillId, SkillLevel>,
): boolean {
  const chance = getBiteChance(temperament, skills);
  if (chance <= 0) return false;
  const probability = chance * (deltaMs / 1000);
  return Math.random() < probability;
}

export function getSatisfactionBonus(
  skills?: Record<SkillId, SkillLevel>,
): number {
  if (!skills) return 0;
  const level = skills.satisfaction_star?.current ?? 0;
  if (level <= 0) return 0;
  const def = SKILL_DEFS.find((s) => s.id === "satisfaction_star")!;
  return def.effectPerLevel[level - 1];
}

export function getSkillUpgradeCost(
  skillId: SkillId,
  currentLevel: number,
): number | null {
  const def = SKILL_DEFS.find((s) => s.id === skillId);
  if (!def || currentLevel >= def.maxLevel) return null;
  return def.costPerLevel[currentLevel];
}

export function createInitialSkills(): Record<SkillId, SkillLevel> {
  return {
    quick_hands: { current: 0, max: 3 },
    soothe_expert: { current: 0, max: 3 },
    satisfaction_star: { current: 0, max: 3 },
    gold_cashier: { current: 0, max: 3 },
    patience_training: { current: 0, max: 3 },
  };
}
