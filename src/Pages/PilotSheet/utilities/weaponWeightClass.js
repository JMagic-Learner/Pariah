import { effectiveRowTonnage } from "./ballisticAfficionado";

// Weight class from the weapon's full tonnage: its own tonnage plus upgrades
// (e.g. Lightweight Barrel −2), with Ballistic Afficionado's reduction when
// the pilot has that trait — the same number the Tonnage box shows.
export const getWeaponWeightClass = (row, ballisticAfficionado = false) => {
  const totalTonnage = effectiveRowTonnage(row, ballisticAfficionado);
  if (totalTonnage <= 2) return "[LIGHT]";
  if (totalTonnage <= 5) return "[MEDIUM]";
  return "[HEAVY]";
};
