import { useState } from "react";
import classNames from "classnames";
import { TextInput } from "../../../Components/TextInput";
import { isLimitedUseItem } from "../../../utils/limitedUseEquipment";
import { TD } from "./TableCells";
import { EquipmentDetailsModal } from "./EquipmentDetailsModal";
import { WeaponUpgradeSelects } from "./WeaponUpgradeSelects";
import { getWeaponWeightClass } from "../utilities/weaponWeightClass";
import {
  isBeamWeapon,
  weaponTonnageOverride,
} from "../utilities/ballisticAfficionado";
import { beamSpecialistFroOverride } from "../utilities/beamSpecialist";

export const EquipmentRow = ({
  row,
  onChange,
  onNameClick,
  onPickUpgrade,
  isWeapon,
  lastCellColSpan = 1,
  sold,
  onSell,
  onClear,
  scavengerToggle,
  detailsLabel = "Notes",
  used,
  onToggleUsed,
  ballisticAfficionado,
  beamSpecialist,
}) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const limitedUse = isLimitedUseItem(row.name);
  const [showUpgrades, setShowUpgrades] = useState(
    () => !!(row.upgrade1 || row.upgrade2),
  );
  // Ballistic Afficionado flags Beam weapons. The Tonnage box shows the
  // weapon's adjusted tonnage (upgrades and/or Ballistic Afficionado).
  const beamNotAllowed =
    ballisticAfficionado && !sold && isBeamWeapon(row.name);
  const tonnageOverride = weaponTonnageOverride(
    row,
    ballisticAfficionado,
    sold,
  );
  // Beam Specialist: show reduced active FRO on Beam weapons.
  const froOverride = beamSpecialistFroOverride(row, beamSpecialist, sold);
  return (
    <>
      <tr
        className={classNames({
          "o-40": sold,
          "bg-washed-red": beamNotAllowed,
        })}
        title={
          beamNotAllowed
            ? "Ballistic Afficionado can only equip Non-Beam, Non-Grenade ranged weapons"
            : undefined
        }
      >
        <TD>
          <div className={onSell || onClear ? "flex items-center" : ""}>
            {onSell && (
              <button
                className={classNames(
                  "f8 ph1 pv0 mr1 bn br1 pointer flex-shrink-0 lh-copy",
                  sold ? "bg-red white" : "bg-near-white dark-gray",
                )}
                onClick={onSell}
                title={sold ? "Click to reinstate" : "Click to sell"}
              >
                {sold ? "SOLD" : "SELL"}
              </button>
            )}
            {onClear && (
              <button
                className="f8 ph1 pv0 mr1 bn br1 pointer flex-shrink-0 lh-copy bg-near-white dark-gray"
                onClick={onClear}
                title="Clear row"
              >
                ×
              </button>
            )}
            <TextInput
              value={row.name}
              onChange={(v) => onChange("name", v)}
              onClick={!sold ? onNameClick : undefined}
              className={classNames({
                strike: sold,
                "red fw7 b--red": beamNotAllowed,
              })}
            />
            {limitedUse && used && (
              <span className="f8 fw6 orange ml1 flex-shrink-0">(USED)</span>
            )}
            {row.name && (
              <button
                className="f8 ph1 pv0 ml1 bn br1 pointer flex-shrink-0 lh-copy bg-near-white dark-gray"
                onClick={() => setDetailsOpen(true)}
                title="View Details"
              >
                View
              </button>
            )}
            {isWeapon && !sold && (
              <button
                className={classNames(
                  "f8 ph1 pv0 ml1 bn br1 pointer flex-shrink-0 lh-copy",
                  showUpgrades
                    ? "bg-dark-green white fw7"
                    : "bg-near-white dark-gray",
                )}
                onClick={() => setShowUpgrades((v) => !v)}
                title="Show/hide weapon upgrades"
              >
                Upgrades {showUpgrades ? "▲" : "▼"}
              </button>
            )}
            {isWeapon && !sold && (
              <span className="f8 fw7 dark-green ml1 flex-shrink-0">
                {getWeaponWeightClass(row, ballisticAfficionado)}
              </span>
            )}
          </div>
          {detailsOpen && (
            <EquipmentDetailsModal
              row={row}
              detailsLabel={detailsLabel}
              onChange={onChange}
              onClose={() => setDetailsOpen(false)}
              sold={sold}
              onSell={onSell}
              onClear={onClear}
              scavengerToggle={scavengerToggle}
              used={used}
              onToggleUsed={onToggleUsed}
              tonnageOverride={tonnageOverride}
              froOverride={froOverride}
            />
          )}
        </TD>
        <TD className="tc">
          <TextInput
            value={row.mcuCost}
            onChange={(v) => onChange("mcuCost", v)}
            className={classNames("tc", { strike: sold })}
          />
          {scavengerToggle && (
            <button
              className={classNames(
                "f8 ph1 pv0 mt1 bn br1 pointer lh-copy w-100",
                scavengerToggle.active
                  ? "bg-dark-green white fw7"
                  : "bg-near-white dark-gray",
              )}
              onClick={scavengerToggle.onClick}
              title="Scavenger: halve this item's MCU cost"
            >
              {scavengerToggle.active ? "−50% ✓" : "Scavenge ½"}
            </button>
          )}
        </TD>
        <TD className="tc">
          <TextInput
            value={froOverride ? froOverride.value : row.fro}
            onChange={(v) => onChange("fro", v)}
            readOnly={!!froOverride}
            title={froOverride?.title}
            className={classNames("tc", {
              "dark-green fw7 bg-washed-green": froOverride,
            })}
          />
        </TD>
        <TD className="tc">
          <TextInput
            value={tonnageOverride ? tonnageOverride.value : row.tonnage}
            onChange={(v) => onChange("tonnage", v)}
            readOnly={!!tonnageOverride}
            title={tonnageOverride?.title}
            className={classNames("tc", {
              "dark-green fw7 bg-washed-green": tonnageOverride,
            })}
          />
        </TD>
        <TD colSpan={lastCellColSpan}>
          <TextInput value={row.notes} onChange={(v) => onChange("notes", v)} />
        </TD>
      </tr>
      {isWeapon && !sold && showUpgrades && (
        <tr>
          <TD colSpan={4 + lastCellColSpan} className="bg-washed-green">
            <WeaponUpgradeSelects
              row={row}
              onChange={onChange}
              onPickUpgrade={onPickUpgrade}
            />
          </TD>
        </tr>
      )}
    </>
  );
};
