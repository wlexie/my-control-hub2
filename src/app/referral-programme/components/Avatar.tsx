import styles from '../referral.module.css';
import { initials } from '../utils/format';

// Initials avatar in the same style as the User & Accounts table.
const PALETTE: Array<[string, string]> = [
  ['#E0E7FF', '#3730A3'],
  ['#FCE7F3', '#9D174D'],
  ['#DCFCE7', '#166534'],
  ['#FFEDD5', '#9A3412'],
  ['#CFFAFE', '#155E75'],
];

function colourFor(name: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

interface PersonProps {
  name: string;
  isYou?: boolean;
  meta?: string;
}

export default function Person({ name, isYou, meta }: PersonProps) {
  const [bg, ink] = colourFor(name);
  return (
    <div className={styles.person}>
      <span aria-hidden="true" className={styles.avatar} style={{ background: bg, color: ink }}>
        {initials(name)}
      </span>
      <div>
        <div>
          {name}
          {isYou ? ' (you)' : ''}
        </div>
        {meta ? <div className={styles.small}>{meta}</div> : null}
      </div>
    </div>
  );
}
