import type { Produto } from '@pf/dominio'

/** Ilustração própria de cada produto. Se houver foto cadastrada, ela aparece no lugar. */
const motivos: Record<Produto['arte']['motivo'], React.ReactNode> = {
  montanha: <><path d="M0 74l26-34 16 20 14-24 44 48v36H0z" fill="#10301f" /><path d="M56 36l10 12-9 5-8-4zM26 40l7 9-8 5-6-4z" fill="#fff" /><circle cx="78" cy="22" r="9" fill="#fff" /></>,
  sol: <><circle cx="50" cy="92" r="42" fill="#e8573f" /><g stroke="#10301f" strokeWidth="5" strokeLinecap="round"><path d="M50 36V16M22 44L12 27M78 44l10-17M6 66l-10-6M94 66l10-6" /></g></>,
  ondas: <g fill="none" stroke="#10301f" strokeWidth="8"><path d="M-10 26q15-16 30 0t30 0 30 0 30 0" /><path d="M-10 52q15-16 30 0t30 0 30 0 30 0" stroke="#fff" /><path d="M-10 78q15-16 30 0t30 0 30 0 30 0" /></g>,
  folhas: <g fill="#10301f"><path d="M50 100V20" stroke="#10301f" strokeWidth="4" /><path d="M50 44Q20 44 16 16q30 0 34 28zM50 44q30 0 34-28-30 0-34 28z" /><path d="M50 82Q18 84 10 54q32-2 40 28zM50 82q32 2 40-28-32-2-40 28z" fill="#fff" /></g>,
  flor: <g transform="translate(50 50)">{[0, 60, 120, 180, 240, 300].map((r) => <ellipse key={r} cy="-24" rx="13" ry="20" fill={r % 120 ? '#fff' : '#10301f'} transform={`rotate(${r})`} />)}<circle r="10" fill="#ffc23d" /></g>,
  graos: <g fill="#10301f">{[[24, 28, 20], [70, 24, -30], [48, 58, 60], [20, 82, -10], [78, 80, 35]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}><ellipse rx="11" ry="16" /><path d="M0-15q7 15 0 30" stroke="#fff" strokeWidth="2.500" fill="none" /></g>)}</g>,
}
export function Arte({ p, grande }: { p: Pick<Produto, 'id' | 'nome' | 'arte' | 'imagem'>; grande?: boolean }) {
  if (p.imagem) return <img className="arte" src={p.imagem} alt={p.nome} loading="lazy" referrerPolicy="no-referrer" />
  const { cor, forma, motivo } = p.arte
  const id = `r-${p.id}-${grande ? 'g' : 'p'}`
  const area = (x: number, y: number, l: number, a: number) => <><clipPath id={id}><rect x={x} y={y} width={l} height={a} rx="4" /></clipPath><g clipPath={`url(#${id})`}><svg x={x} y={y} width={l} height={a} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">{motivos[motivo]}</svg></g></>
  return (
    <svg className="arte" viewBox="0 0 200 220" role="img" aria-label={`Ilustração: ${p.nome}`}>
      <ellipse cx="100" cy="207" rx="66" ry="7" fill="#10301f" opacity=".16" />
      {forma === 'pacote' && <><path d="M46 40l5-22h98l5 22 5 160q0 6-6 6H47q-6 0-6-6z" fill={cor} /><path d="M46 40h108l-5-22H51z" fill="#10301f" opacity=".28" /><path d="M46 40h108" stroke="#10301f" strokeWidth="2.500" /><rect x="92" y="25" width="16" height="7" rx="3" fill="#fff" />{area(50, 52, 100, 92)}<rect x="50" y="152" width="100" height="40" rx="4" fill="#fff" />
        <text x="100" y="178" textAnchor="middle" fontFamily="'Bricolage Grotesque Variable'" fontWeight="750" fontSize={p.nome.length > 8 ? 17 : 21} fill="#10301f">{p.nome}</text></>}
      {forma === 'caneca' && <><path d="M146 96q40-4 36 32t-44 34" fill="none" stroke={cor} strokeWidth="13" /><path d="M34 70h116v104q0 30-30 30H64q-30 0-30-30z" fill={cor} /><path d="M32 70h120" stroke="#10301f" strokeWidth="7" strokeLinecap="round" />{area(46, 92, 92, 76)}<path d="M72 54q-8-12 0-22t0-20M104 54q-8-12 0-22t0-20" stroke="#10301f" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".45" /></>}
      {forma === 'coador' && <><path d="M26 58h148l-46 88H72z" fill={cor} /><path d="M52 58l26 88M80 58l12 88M120 58l-12 88M148 58l-26 88" stroke="#10301f" strokeWidth="3" opacity=".35" /><path d="M24 58h152" stroke="#10301f" strokeWidth="8" strokeLinecap="round" /><path d="M166 74q30 2 20 28t-38 14" fill="none" stroke={cor} strokeWidth="11" /><rect x="50" y="146" width="100" height="13" rx="6" fill="#10301f" /><path d="M100 162v14" stroke="#10301f" strokeWidth="5" strokeLinecap="round" strokeDasharray="5 9" /><path d="M66 184h68v8q0 14-14 14H80q-14 0-14-14z" fill="#fff" stroke="#10301f" strokeWidth="3" /></>}
      {forma === 'moedor' && <><path d="M100 40h58" stroke="#10301f" strokeWidth="8" strokeLinecap="round" /><circle cx="160" cy="28" r="12" fill="#ff8162" /><path d="M160 36v6M100 36v26" stroke="#10301f" strokeWidth="8" /><path d="M58 60h84l-12 36H70z" fill="#10301f" /><rect x="60" y="96" width="80" height="110" rx="12" fill={cor} /><g>{area(70, 110, 60, 60)}</g><rect x="60" y="180" width="80" height="8" fill="#10301f" opacity=".3" /></>}
    </svg>
  )
}
