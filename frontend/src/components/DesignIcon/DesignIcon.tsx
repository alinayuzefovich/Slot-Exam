import plusWhite from "../../assets/design/plusWhite.svg";
import profile from "../../assets/design/profile.svg";
import profileInactive from "../../assets/design/profileInactive.svg";
import brand from "../../assets/design/brand.svg";
import cross from "../../assets/design/cross.svg";
import success from "../../assets/design/success.svg";
import info from "../../assets/design/info.svg";
import check from "../../assets/design/check.svg";
import plus from "../../assets/design/plus.svg";
import back from "../../assets/design/back.svg";
import trash from "../../assets/design/trash.svg";
import copy from "../../assets/design/copy.svg";
import share from "../../assets/design/share.svg";
import shareWhite from "../../assets/design/shareWhite.svg";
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
    <img className="design-icon" src={assets[name]} alt="" aria-hidden="true" />
  );
}
