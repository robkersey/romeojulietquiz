import Link from "next/link";
import { signOut } from "@/app/actions";

export function Bar({ role }: { role?: "parent" | "student" }) {
  return (
    <nav className="bar wrap" aria-label="Main">
      <Link href="/" className="brand">Star-crossed</Link>
      {role && (
        <>
          <Link href="/quotes">Quotes</Link>
          <form action={signOut}>
            <button className="link">Sign out</button>
          </form>
        </>
      )}
    </nav>
  );
}

interface Star {
  quote_id: string;
  theme: string;
  level: number;
  mastered: boolean;
  start: string;
}

/** One star per quote. It grows with each level and turns gold once the quote is known by heart. */
export function Constellation({ stars }: { stars: Star[] }) {
  const W = 720;
  const H = 165;
  const lift = [0.62, 0.25, 0.5, 0.15, 0.55, 0.3, 0.66];
  const at = stars.map((_, i) => ({ x: 50 + (i * (W - 100)) / Math.max(1, stars.length - 1), y: 20 + lift[i % lift.length] * 130 }));
  const mastered = stars.filter((s) => s.mastered).length;
  return (
    <svg className="stars" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mastered} of ${stars.length} quotes known by heart`}>
      {at.slice(1).map((p, i) => (
        <line key={i} className={stars[i].mastered && stars[i + 1].mastered ? "line lit" : "line"} x1={at[i].x} y1={at[i].y} x2={p.x} y2={p.y} />
      ))}
      {stars.map((s, i) => {
        const r = s.mastered ? 12 : 3 + s.level * 1.6;
        const { x, y } = at[i];
        const k = r * 0.28;
        return (
          <g key={s.quote_id}>
            <circle cx={x} cy={y} r={r + 7} fill="#141a3c" />
            <path className="star"
              d={`M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`}
              fill={s.mastered ? "#f2b632" : "#fff"}
              opacity={s.mastered ? 1 : 0.45 + s.level * 0.13}
            />
            <text x={x} y={y + 32}>{s.theme.split(" ")[0]}</text>
          </g>
        );
      })}
    </svg>
  );
}
