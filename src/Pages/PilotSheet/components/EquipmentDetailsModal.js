import { useState } from "react";
import classNames from "classnames";
import { KeywordDialog } from "../../../Components/KeywordDialog";
import { TextInput } from "../../../Components/TextInput";
import { lookupWeaponInfo } from "../utilities/lookupWeaponInfo";
import { lookupSupportInfo } from "../utilities/lookupSupportInfo";
import { isLimitedUseItem } from "../../../utils/limitedUseEquipment";
import { useMediaQuery } from "@custom-react-hooks/all";
import { Z_MODAL } from "../../../utils/zIndex";
import {
  WeaponReferenceInfo,
  SupportReferenceInfo,
} from "./EquipmentReferenceInfo";

export const EquipmentDetailsModal = ({
  row,
  detailsLabel,
  onChange,
  onClose,
  sold,
  onSell,
  onClear,
  scavengerToggle,
  used,
  onToggleUsed,
  tonnageOverride,
  froOverride,
}) => {
  const isMobile = useMediaQuery("(max-width: 600px)");
  const [kwDialog, setKwDialog] = useState(null);
  const weaponInfo = lookupWeaponInfo(row.name);
  const supportInfo = !weaponInfo ? lookupSupportInfo(row.name) : null;
  const limitedUse = isLimitedUseItem(row.name);
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: Z_MODAL,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: isMobile ? "" : "center",
        justifyContent: isMobile ? "" : "center",
      }}
      onClick={onClose}
    >
      <KeywordDialog kw={kwDialog} onClose={() => setKwDialog(null)} />
      <div
        style={{
          width: isMobile ? "100vw" : "90vw",
          maxWidth: isMobile ? "100vw" : "26rem",
          height: isMobile ? "100vh" : undefined,
          maxHeight: isMobile ? "100vh" : "85vh",
          overflowY: "auto",
          background: "white",
          borderRadius: isMobile ? 0 : "4px",
        }}
        className="pa3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb3">
          <span className="fw7 f5 truncate pr2">
            {row.name || "Equipment Details"}
          </span>
          <button
            onClick={onClose}
            className="bn bg-transparent fw7 f4 pointer dim lh-solid flex-shrink-0"
          >
            ✕
          </button>
        </div>

        <label className="db f7 fw6 gray mb1">Name</label>
        <TextInput
          value={row.name}
          onChange={(v) => onChange("name", v)}
          className="w-100 mb3"
          isMobile={isMobile}
        />

        {limitedUse && onToggleUsed && (
          <button
            className={classNames(
              "f7 ph2 pv2 mb3 bn br1 pointer lh-copy w-100",
              {
                "bg-orange white fw7": used,
                "bg-near-white dark-gray": !used,
              },
            )}
            onClick={onToggleUsed}
            title="[LIMITED USE(1)] — track whether this has been deployed"
          >
            {used ? "Used this scenario ✓ (click to reset)" : "Mark as Used"}
          </button>
        )}

        {weaponInfo && (
          <WeaponReferenceInfo
            weaponInfo={weaponInfo}
            setKwDialog={setKwDialog}
          />
        )}

        {supportInfo && (
          <SupportReferenceInfo
            supportInfo={supportInfo}
            setKwDialog={setKwDialog}
          />
        )}

        <div className="flex mb3" style={{ gap: "0.5rem" }}>
          <div className="flex-auto">
            <label className="db f7 fw6 gray mb1">MCU Cost</label>
            <TextInput
              value={row.mcuCost}
              onChange={(v) => onChange("mcuCost", v)}
              className="tc w-100"
            />
          </div>
          <div className="flex-auto">
            <label className="db f7 fw6 gray mb1 nowrap">
              Passive/Active FRO
            </label>
            <TextInput
              value={froOverride ? froOverride.value : row.fro}
              onChange={(v) => onChange("fro", v)}
              readOnly={!!froOverride}
              title={froOverride?.title}
              className={classNames("tc w-100", {
                "dark-green fw7 bg-washed-green": froOverride,
              })}
            />
          </div>
          <div className="flex-auto">
            <label className="db f7 fw6 gray mb1">Tonnage</label>
            <TextInput
              value={tonnageOverride ? tonnageOverride.value : row.tonnage}
              onChange={(v) => onChange("tonnage", v)}
              readOnly={!!tonnageOverride}
              title={tonnageOverride?.title}
              className={classNames("tc w-100", {
                "dark-green fw7 bg-washed-green": tonnageOverride,
              })}
            />
          </div>
        </div>

        <label className="db f7 fw6 gray mb1">{detailsLabel}</label>
        <TextInput
          value={row.notes}
          onChange={(v) => onChange("notes", v)}
          className="w-100 mb3"
        />

        {scavengerToggle && (
          <button
            className={classNames(
              "f7 ph2 pv2 mb3 bn br1 pointer lh-copy w-100",
              {
                "bg-dark-green white fw7": scavengerToggle.active,
                "bg-near-white dark-gray": !scavengerToggle.active,
              },
            )}
            onClick={scavengerToggle.onClick}
          >
            {scavengerToggle.active ? "−50% MCU ✓" : "Scavenge ½ MCU"}
          </button>
        )}

        {(onSell || onClear) && (
          <div className="flex" style={{ gap: "0.5rem" }}>
            {onSell && (
              <button
                className={classNames("f7 ph3 pv2 bn br1 pointer flex-auto", {
                  "bg-red white": sold,
                  "bg-near-white dark-gray": !sold,
                })}
                onClick={onSell}
              >
                {sold ? "Reinstate" : "Sell"}
              </button>
            )}
            {onClear && (
              <button
                className="f7 ph3 pv2 bn br1 pointer flex-auto bg-near-white dark-gray"
                onClick={() => {
                  onClear();
                  onClose();
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
