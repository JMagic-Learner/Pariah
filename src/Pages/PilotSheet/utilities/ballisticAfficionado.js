import { lookupWeaponInfo } from "./lookupWeaponInfo";
import { hasWeaponType } from "../../../utils/weaponType";
import { UPGRADES } from "../../../Data/UpgradeArray";
import { parseMCU } from "./parseMCU";

// Ballistic Afficionado (pilot trait): every Non-Beam, Non-Grenade ranged
// weapon has its tonnage reduced by 2, to a minimum of 1. The pilot may only
// equip those weapons, so Beam weapons get flagged on the sheet.
export const BALLISTIC_TRAIT = "Ballistic Afficionado";

export const isBallisticWeapon = (name) => {
  const info = lookupWeaponInfo(name);
  return (
    !!info &&
    info.kind === "Ranged" &&
    info.damageType !== "Beam" &&
    !hasWeaponType(info.type, "Grenade")
  );
};

export const isBeamWeapon = (name) =>
  lookupWeaponInfo(name)?.damageType === "Beam";

// −2 tons, floored at 1. A weapon already at 1 ton or less is left alone
// rather than being raised to 1.
export const ballisticTonnage = (ton) => (ton > 1 ? Math.max(1, ton - 2) : ton);

// Tonnage added (or removed, e.g. Lightweight Barrel −2) by a row's weapon
// upgrades.
export const upgradeTonnage = (row) =>
  [row.upgrade1, row.upgrade2].reduce((sum, name) => {
    const upgrade = name ? UPGRADES.find((u) => u.name === name) : null;
    return sum + (upgrade ? parseMCU(upgrade.ton) : 0);
  }, 0);

// A row's full tonnage: its own tonnage plus upgrades, then Ballistic
// Afficionado's −2 (min 1) on that combined weapon tonnage when the pilot has
// the trait and the row is a Non-Beam, Non-Grenade ranged weapon. Applying
// the trait to the combined value is what lets it stack with upgrades like
// Lightweight Barrel without dropping the weapon below 1 ton.
export const effectiveRowTonnage = (row, hasTrait) => {
  const total = parseMCU(row.tonnage) + upgradeTonnage(row);
  return hasTrait && isBallisticWeapon(row.name)
    ? ballisticTonnage(total)
    : total;
};

// What a row's Tonnage box should show when its tonnage is adjusted, by
// weapon upgrades (Heavy Barrel +4, Lightweight Barrel −2, ...) and/or
// Ballistic Afficionado: { value, title }, or null to show the typed value.
// The box goes read-only while this applies; the typed value stays stored as
// the base so nothing is ever applied twice.
export const weaponTonnageOverride = (row, hasTrait, sold) => {
  if (sold) return null;
  const base = parseMCU(row.tonnage);
  const value = effectiveRowTonnage(row, hasTrait);
  if (value === base) return null;
  const parts = [`Base ${base} ton`];
  [row.upgrade1, row.upgrade2].forEach((name) => {
    const upgrade = name ? UPGRADES.find((u) => u.name === name) : null;
    const ton = upgrade ? parseMCU(upgrade.ton) : 0;
    if (ton) {
      parts.push(
        `${name.replace(/^Upgrade:/, "")} ${ton > 0 ? "+" : ""}${ton}`,
      );
    }
  });
  const withoutTrait = base + upgradeTonnage(row);
  if (value !== withoutTrait) {
    parts.push("Ballistic Afficionado −2 (min 1)");
  }
  return { value: String(value), title: `${parts.join(", ")} = ${value} ton` };
};
