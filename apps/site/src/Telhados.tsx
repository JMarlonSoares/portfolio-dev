/** Ilustração original: casas sob o céu da manhã. Luz vinda da esquerda. */
const casas = [
  { x: 20, y: 330, l: 210, a: 150, t: 95, cor: '#f4e9dc', telha: '#c9502a' },
  { x: 250, y: 270, l: 260, a: 210, t: 130, cor: '#ffffff', telha: '#b83a14' },
  { x: 540, y: 345, l: 180, a: 135, t: 80, cor: '#f7d9a8', telha: '#8f3a22' },
]
export function Telhados() {
  return (
    <svg viewBox="0 0 760 480" role="img" aria-label="Ilustração de três casas com telhados de barro" preserveAspectRatio="xMidYMax slice">
      <defs>
        <pattern id="telha" width="26" height="16" patternUnits="userSpaceOnUse"><path d="M0 0q13 16 26 0" fill="none" stroke="#0002" strokeWidth="3" /></pattern>
        <linearGradient id="ceu" x2="0" y2="1"><stop stopColor="#8fd0e6" /><stop offset="1" stopColor="#d9eff6" /></linearGradient>
      </defs>
      <rect width="760" height="480" fill="url(#ceu)" />
      <circle cx="120" cy="105" r="44" fill="#fff6d8" />
      <path d="M0 330q140-90 290-30t260-40 210 20v200H0z" fill="#a9cfc6" /><path d="M0 380q200-60 400-10t360-20v130H0z" fill="#7fb3a6" />
      {casas.map((c) => {
        const topo = c.y - c.t; const meio = c.x + c.l / 2; const base = c.y + c.a
        const telhado = `M${c.x - 24} ${c.y}L${meio} ${topo}L${c.x + c.l + 24} ${c.y}z`
        return (
          <g key={c.x}>
            <rect x={c.x} y={c.y} width={c.l} height={c.a} fill={c.cor} />
            <path d={`M${meio + c.l / 5} ${c.y}h${c.l * 0.3}v${c.a}h${-c.l * 0.3}z`} fill="#12303b14" />
            <path d={telhado} fill={c.telha} /><path d={telhado} fill="url(#telha)" />
            <path d={`M${meio} ${topo}L${c.x + c.l + 24} ${c.y}H${meio}z`} fill="#0002" />
            <path d={`M${c.x} ${c.y}h${c.l}v12H${c.x}z`} fill="#12303b26" />
            <rect x={c.x + 26} y={c.y + 38} width="44" height="48" fill="#12303b" /><path d={`M${c.x + 26} ${c.y + 86}l44-48v48z`} fill="#3d6b7a" />
            <rect x={c.x + c.l - 78} y={base - 84} width="46" height="84" fill="#b83a14" /><circle cx={c.x + c.l - 42} cy={base - 40} r="3.5" fill="#fff6d8" />
          </g>
        )
      })}
      <rect y="464" width="760" height="16" fill="#12303b" />
      <g stroke="#12303b" strokeWidth="6" strokeLinecap="round"><path d="M462 478 408 250M492 478 438 250" /><path d="M456 440h30M448 404h30M439 368h30M431 332h30M422 296h30" strokeWidth="5" /></g>
    </svg>
  )
}
const desenhos: Record<string, string> = {
  telhado: 'M10 50 50 18l40 32M22 42v34h56V42M40 76V56h20v20', fachada: 'M24 82V18h52v64M36 30h10v10H36zM54 30h10v10H54zM36 50h10v10H36zM54 50h10v10H54zM44 82V70h12v12',
  comum: 'M14 82V34h72v48M14 34l36-16 36 16M30 82V50h16v32M58 50h16v14H58z', preventiva: 'M20 24h60v56H20zM20 40h60M36 16v14M64 16v14M36 60l9 9 19-19',
}
export const DesenhoServico = ({ id }: { id: string }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"><path d={desenhos[id]} /></svg>
)
