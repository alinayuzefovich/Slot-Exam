import { ThemedIcon } from "../ThemedIcon/ThemedIcon";
import plusWhite from "../../assets/icons/plusWhite.svg";
import profile from "../../assets/icons/profile.svg";
import profileInactive from "../../assets/icons/profileInactive.svg";
import brand from "../../assets/icons/brand.svg";
import cross from "../../assets/icons/cross.svg";
import success from "../../assets/icons/success.svg";
import info from "../../assets/icons/info.svg";
import check from "../../assets/icons/check.svg";
import plus from "../../assets/icons/plus.svg";
import back from "../../assets/icons/back.svg";
import trash from "../../assets/icons/trash.svg";
import copy from "../../assets/icons/copy.svg";
import share from "../../assets/icons/share.svg";
import shareWhite from "../../assets/icons/shareWhite.svg";
const assets = {
  plusWhite,
  profile,
  profileInactive,
  brand,
  cross,
  success,
  info,
  check,
  plus,
  back,
  trash,
  copy,
  share,
  shareWhite,
};
export function DesignIcon({ name }: { name: keyof typeof assets }) {
  return (
    <ThemedIcon className="design-icon" src={assets[name]} alt="" aria-hidden="true" />
  );
}
