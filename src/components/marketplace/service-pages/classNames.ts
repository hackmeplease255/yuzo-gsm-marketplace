import styles from "./ServiceDetailPage.module.css";

export const cx = (...names: Array<string | false | null | undefined>) =>
  names
    .filter(Boolean)
    .map((name) => styles[name as string])
    .join(" ");
