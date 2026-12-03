import { parseMCU } from "../utilities/parseMCU";
import { lookupSupportMCU } from "../utilities/lookupMCU";
import { SUPPORT_POOL } from "../../../Data/SupportPool";
import { RANGED } from "../../../Data/RangedWeaponsArray";
import { MELEE } from "../../../Data/MeleeWeaponsArray";
import { UPGRADES } from "../../../Data/UpgradeArray";
import {
  BALLISTIC_TRAIT,
  effectiveRowTonnage,
} from "../utilities/ballisticAfficionado";
import { BEAM_SPECIALIST_TRAIT } from "../utilities/beamSpecialist";

const upgradeStatFor = (row, key) =>
  [row.upgrade1, row.upgrade2].reduce((sum, name) => {
    const upgrade = UPGRADES.find((u) => u.name === name);
    return sum + (upgrade ? parseMCU(upgrade[key]) : 0);
  }, 0);

const NON_HEAD_LOCATION_KEYS = [
  "torso",
  "rightArm",
  "leftArm",
  "rightLeg",
  "leftLeg",
];

// A shield with a weapon fused onto it ("Shield + Missile Pod 2", "Shield
// Binders (Shield + B.Cannon)", "Composite Shields (Beam SMG)", "Shield
// Boosters (Beam Cannon) x2") — anything shield-named that also carries a
// weapon component. A shield fused with a non-weapon system instead (e.g.
// "Shield Booster (Heavy Boosters)", just a shield + thruster unit) doesn't
// match this and falls through to the normal support-equipment lookup.
const WEAPON_HINT_RE =
  /\+|binder|gatling|cannon|rifle|\bsmg\b|bits|gauntlet|missile pod|composite|cqc weapon/i;
const isShieldWeaponCombo = (name) =>
  /\bshields?\b/i.test(name) && WEAPON_HINT_RE.test(name);

// Matches any plain defensive shield ("Shield", "Heavy Shield", "Beam
// Shield", "Shield (Shoulder)", "Shields {Extra Arm Left) [20]", ...) but
// not a shield combo (see above) or a mislabeled booster/binder — those
// keep going through their own refund logic below.
const NON_SHIELD_RE =
  /\+|booster|binder|gatling|cannon|rifle|\bsmg\b|bits|gauntlet|missile pod|composite/i;
const isPureShield = (name) =>
  /\bshields?\b/i.test(name) && !NON_SHIELD_RE.test(name);

// Centralizes every stat/limit that's *derived* from a pilot slot's raw
// state (traits, equipment, choices) rather than stored directly, so the
// panel component only has to read the results.
export const usePilotDerivedStats = ({
  traits,
  baseEquip,
  soldBase,
  addlEquip,
  soldAddl,
  scavengerChoice,
  mcu,
  tonnageLimit,
  locations,
  purgeArmor,
  mechanicChoice,
  newtypeChoice1,
  newtypeChoice2,
  cyberNewtypeChoice,
  ramboChoice,
  grypsVetChoice,
  rookieChoice,
  childSoldierChoice1,
  childSoldierChoice2,
}) => {
  const hasMechanic = traits.some((t) => t === "Mechanic");
  const hasNewtype = traits.some((t) => t === "Newtype");
  const hasCyberNewtype = traits.some(
    (t) => t === "Cyber-Newtype" || t === "Cyber-Newtype (TITANS)",
  );
  const hasRambo = traits.some((t) => t === "Rambo");
  const hasRookie = traits.some((t) => t === "Rookie");
  const hasChildSoldier = traits.some((t) => t === "Child Soldier");
  const hasScavenger = traits.some((t) => t === "Scavenger");
  const hasPurgableArmor =
    baseEquip.some((row, i) => row.name === "Purgable Armor" && !soldBase[i]) ||
    addlEquip.some((row, i) => row.name === "Purgable Armor" && !soldAddl[i]);
  const hasGrypsVet = traits.some((t) => t === "Gryps War Veteran (REZEON)");
  const hasHonorable = traits.some((t) => t === "Honorable");
  // Purchased stat traits. The free ECOA versions ("Gunnery (ECOA)", ...)
  // give the same +1 but are counted separately so they don't block the
  // ALICE System bonus, which only excludes *purchased* traits.
  const purchasedGunnery = traits.filter((t) => t === "Gunnery").length;
  const purchasedBrawler = traits.filter((t) => t === "Brawler").length;
  const purchasedPiloting = traits.filter((t) => t === "Piloting").length;
  const gunneryTraitCount =
    purchasedGunnery + traits.filter((t) => t === "Gunnery (ECOA)").length;
  const brawlerTraitCount =
    purchasedBrawler + traits.filter((t) => t === "Brawler (ECOA)").length;
  const pilotingTraitCount =
    purchasedPiloting + traits.filter((t) => t === "Piloting (ECOA)").length;
  const hasWarcriminal = traits.some((t) => t === "War Criminal");
  const hasBallisticAfficionado = traits.some((t) => t === BALLISTIC_TRAIT);
  const hasBeamSpecialist = traits.some((t) => t === BEAM_SPECIALIST_TRAIT);

  // ALICE System (also "GUND Format (Alice System)"): +1 Gunnery and +1 Brawl,
  // but only if the pilot did not purchase Brawl/Gunnery/Newtype traits.
  const hasAliceSystem =
    baseEquip.some(
      (row, i) => /alice system/i.test(row.name || "") && !soldBase[i],
    ) ||
    addlEquip.some(
      (row, i) => /alice system/i.test(row.name || "") && !soldAddl[i],
    );
  const aliceBonus =
    hasAliceSystem &&
    purchasedGunnery === 0 &&
    purchasedBrawler === 0 &&
    !hasNewtype &&
    !hasCyberNewtype
      ? 1
      : 0;

  const gsBonus =
    gunneryTraitCount +
    aliceBonus +
    (hasNewtype
      ? (newtypeChoice1 === "gs" ? 1 : 0) + (newtypeChoice2 === "gs" ? 1 : 0)
      : 0) +
    (hasCyberNewtype && cyberNewtypeChoice === "gs" ? 1 : 0) +
    (hasRambo && ramboChoice === "gs" ? 1 : 0) +
    (hasGrypsVet && grypsVetChoice === "gs" ? 1 : 0) +
    (hasHonorable ? 1 : 0) +
    (hasRookie && rookieChoice === "gs" ? -1 : 0) +
    (hasChildSoldier
      ? (childSoldierChoice1 === "gs" ? -1 : 0) +
        (childSoldierChoice2 === "gs" ? -1 : 0)
      : 0);
  const brBonus =
    brawlerTraitCount +
    aliceBonus +
    (hasNewtype
      ? (newtypeChoice1 === "br" ? 1 : 0) + (newtypeChoice2 === "br" ? 1 : 0)
      : 0) +
    (hasCyberNewtype && cyberNewtypeChoice === "br" ? 1 : 0) +
    (hasRambo && ramboChoice === "br" ? 1 : 0) +
    (hasGrypsVet && grypsVetChoice === "br" ? 1 : 0) +
    (hasHonorable ? 1 : 0) +
    (hasRookie && rookieChoice === "br" ? -1 : 0) +
    (hasChildSoldier
      ? (childSoldierChoice1 === "br" ? -1 : 0) +
        (childSoldierChoice2 === "br" ? -1 : 0)
      : 0);
  const psBonus =
    pilotingTraitCount +
    (hasNewtype
      ? (newtypeChoice1 === "ps" ? 1 : 0) + (newtypeChoice2 === "ps" ? 1 : 0)
      : 0) +
    (hasCyberNewtype && cyberNewtypeChoice === "ps" ? 1 : 0) +
    (hasGrypsVet && grypsVetChoice === "ps" ? 1 : 0) +
    (hasRookie && rookieChoice === "ps" ? -1 : 0) +
    (hasChildSoldier
      ? (childSoldierChoice1 === "ps" ? -1 : 0) +
        (childSoldierChoice2 === "ps" ? -1 : 0)
      : 0);

  // Counts unsold equipment rows (base + additional) matching `match`.
  const countEquipped = (match) =>
    baseEquip.filter((row, i) => match(row.name) && !soldBase[i]).length +
    addlEquip.filter((row, i) => match(row.name) && !soldAddl[i]).length;
  const efrCount = countEquipped((name) => name === "Enhanced Fusion Reactors");
  // Helium-3 Fuel Tank (Torso / Left Arm / Right Arm / Left Leg / Right Leg)
  const heliumCount = countEquipped((name) =>
    (name || "").startsWith("Helium-3 Fuel Tank"),
  );
  const froBonus =
    (hasMechanic && mechanicChoice === "fro" ? 2 : 0) +
    efrCount * 2 +
    heliumCount;
  const effectiveTonnageLimit =
    Number(tonnageLimit) +
    (hasMechanic && mechanicChoice === "tonnage" ? 6 : 0);

  const mcuLimit =
    250 +
    (traits.some((t) => t === "One Year War Veteran") ? 75 : 0) +
    (traits.some((t) => t === "CORRUPT GOVERNMENT (EF GENERAL)") ? 50 : 0);

  // Selling a stock (FREE) item refunds MCU: plain shields are a flat 5,
  // shield/weapon combos are a flat 15, support equipment refunds its full
  // catalog cost, weapons only refund a flat amount. A non-FREE item
  // (already paid for) refunds its own listed cost.
  const sellRefund = (row) => {
    const isFree = String(row.mcuCost).trim().toUpperCase() === "FREE";
    if (!isFree) return parseMCU(row.mcuCost);
    if (isPureShield(row.name)) return 5;
    if (isShieldWeaponCombo(row.name)) return 15;
    const supportMCU = lookupSupportMCU(row.name);
    return supportMCU !== null ? supportMCU : 10;
  };

  const totalMCU =
    parseMCU(mcu) +
    baseEquip.reduce((sum, row, i) => {
      if (!soldBase[i])
        return sum + parseMCU(row.mcuCost) + upgradeStatFor(row, "mcu");
      return sum - sellRefund(row);
    }, 0) +
    addlEquip.reduce((sum, row, i) => {
      if (soldAddl[i]) return sum - sellRefund(row);
      const cost = parseMCU(row.mcuCost);
      const isDiscounted =
        hasScavenger &&
        scavengerChoice === String(i) &&
        (SUPPORT_POOL.some((s) => s.name === row.name) ||
          RANGED.some((w) => w.name === row.name) ||
          MELEE.some((w) => w.name === row.name));
      return (
        sum +
        (isDiscounted ? Math.floor(cost / 2) : cost) +
        upgradeStatFor(row, "mcu")
      );
    }, 0);

  const purgeArmorTonnageSavings =
    hasPurgableArmor && purgeArmor
      ? NON_HEAD_LOCATION_KEYS.filter((k) => !locations[k]?.destroyed).length *
        2
      : 0;
  const purgedArmorFor = (key) => {
    if (!hasPurgableArmor || !purgeArmor) return null;
    if (key === "head") return null;
    const loc = locations[key];
    if (!loc || loc.destroyed) return null;
    return {
      current: Math.max(1, Number(loc.current || 0) - 10),
      max: Math.max(1, Number(loc.max || 0) - 10),
    };
  };

  // Row tonnage + upgrades, with Ballistic Afficionado applied (see helper).
  const rowTonnage = (row) => effectiveRowTonnage(row, hasBallisticAfficionado);

  const totalTonnage = Math.max(
    0,
    baseEquip.reduce(
      (sum, row, i) => sum + (soldBase[i] ? 0 : rowTonnage(row)),
      0,
    ) +
      addlEquip.reduce(
        (sum, row, i) => sum + (soldAddl[i] ? 0 : rowTonnage(row)),
        0,
      ) -
      purgeArmorTonnageSavings,
  );

  // Featherweight: an MSU carrying 9 tons or less gets +4" base movement
  // and +1 EVA. A blank sheet (0 tons) doesn't count.
  const isFeatherweight = totalTonnage > 0 && totalTonnage <= 9;

  return {
    hasMechanic,
    hasNewtype,
    hasCyberNewtype,
    hasRambo,
    hasRookie,
    hasChildSoldier,
    hasScavenger,
    hasPurgableArmor,
    hasGrypsVet,
    hasHonorable,
    hasWarcriminal,
    hasBallisticAfficionado,
    hasBeamSpecialist,
    hasAliceSystem,
    aliceBonus,
    gunneryTraitCount,
    brawlerTraitCount,
    pilotingTraitCount,
    gsBonus,
    brBonus,
    psBonus,
    froBonus,
    effectiveTonnageLimit,
    mcuLimit,
    totalMCU,
    purgeArmorTonnageSavings,
    purgedArmorFor,
    totalTonnage,
    isFeatherweight,
  };
};
