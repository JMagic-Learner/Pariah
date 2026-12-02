import { isBeamWeapon } from "./ballisticAfficionado";

// Beam Specialist (pilot trait): reduce the active FRO cost of Beam weapons
// by 1, to a minimum of 1.
export const BEAM_SPECIALIST_TRAIT = "Beam Specialist";

// −1 per number, floored at 1; values already at 1 or less are left alone.
// Works on split values like "3 / 1" (→ "2 / 1"); dashes pass through.
export const beamSpecialistFro = (fro) =>
  String(fro ?? "").replace(/\d+(\.\d+)?/g, (n) => {
    const v = Number(n);
    return String(v > 1 ? Math.max(1, v - 1) : v);
  });

// What a row's FRO box should show when Beam Specialist changes it:
// { value, title }, or null to show the typed value. Like the Ballistic
// Afficionado tonnage override, the box goes read-only while this applies and
// the typed value stays stored as the base.
export const beamSpecialistFroOverride = (row, hasTrait, sold) => {
  if (!hasTrait || sold || !isBeamWeapon(row.name)) return null;
  const base = String(row.fro ?? "").trim();
  const value = beamSpecialistFro(base);
  if (value === base) return null;
  return {
    value,
    title: `Base ${base} FRO, Beam Specialist −1 (min 1) = ${value} FRO`,
  };
};
