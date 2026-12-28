import { Icon, type IconName } from "./Icon";

/** Small rounded icon square used at the start of rows and cards. */
export function IconTile({ icon, tone = "blue" }: { icon: IconName; tone?: "blue" | "green" | "purple" | "orange" | "pink" | "teal" }) {
  return (
    <span className={`tile tile--${tone}`} aria-hidden="true">
      <Icon name={icon} />
    </span>
  );
}
