// Jab, o tatu-bola boxeador: mascote do app. Desenho próprio em SVG, sem imagem externa.
// O casco dele é o "escudo" das regras; enrolado em bola, ele dorme na semana pausada.
import type { Humor } from "@/lib/mascote";

export const C = {
  casco: "#8f7b66",
  faixas: "#6f5e4d",
  pele: "#a3907a",
  barriga: "#ead7ba",
  focinho: "#c4ad92",
  focinhoRisco: "#ad957a",
  orelha: "#d9a59a",
  nariz: "#3a2e24",
  luva: "#e8452c",
  luvaBrilho: "#ff8a6a",
  punho: "#f4ede4",
  olho: "#2a211a",
  faixa: "#e8452c",
  faixaSombra: "#c7351f",
  bochecha: "#f08a78",
  azul: "#5aa9ff",
};

type Ponto = readonly [number, number];
export type Olhos = "normal" | "feliz" | "preocupado" | "triste" | "firme";
export type Boca = "sorriso" | "aberta" | "ondulada" | "triste" | "firme";

const ROTULO: Record<Humor, string> = {
  feliz: "feliz",
  guarda: "na guarda",
  comemorando: "comemorando",
  preocupado: "preocupado",
  escudo: "protegido pelo casco",
  triste: "caído, mas levantando",
  dormindo: "dormindo enrolado",
};

export function Luva({ p: [x, y] }: { p: Ponto }) {
  return (
    <>
      <circle cx={x} cy={y} r={17} fill={C.luva} />
      <circle cx={x - 6} cy={y - 6} r={5} fill={C.luvaBrilho} opacity={0.8} />
      <rect x={x - 12} y={y + 11} width={24} height={9} rx={3} fill={C.punho} />
    </>
  );
}

function Braco({ de: [x1, y1], ate: [x2, y2] }: { de: Ponto; ate: Ponto }) {
  return <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={C.pele} strokeWidth={11} strokeLinecap="round" />;
}

function OlhoAberto({ x, y = 70, pupila = 1 }: { x: number; y?: number; pupila?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={7.5} fill="#fff" />
      <circle cx={x + 1} cy={y + pupila} r={4} fill={C.olho} />
      <circle cx={x + 2.5} cy={y - 1} r={1.4} fill="#fff" />
    </>
  );
}

function Sobrancelhas({ inclinacao }: { inclinacao: "alta" | "brava" }) {
  // "alta": pontas de dentro levantadas (preocupação); "brava": pontas de dentro baixas (foco).
  const [a, b] = inclinacao === "alta" ? [61, 56] : [59, 63];
  return (
    <>
      <path d={`M78 ${a} L93 ${b}`} stroke={C.olho} strokeWidth={3} strokeLinecap="round" />
      <path d={`M107 ${b} L122 ${a}`} stroke={C.olho} strokeWidth={3} strokeLinecap="round" />
    </>
  );
}

function OlhosDoJab({ tipo }: { tipo: Olhos }) {
  switch (tipo) {
    case "feliz":
      return (
        <>
          {[86, 114].map((x) => (
            <path
              key={x}
              d={`M${x - 7} 73 Q${x} 63 ${x + 7} 73`}
              stroke={C.olho}
              strokeWidth={3.2}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </>
      );
    case "triste":
      return (
        <>
          {[86, 114].map((x) => (
            <g key={x}>
              <OlhoAberto x={x} y={72} pupila={2} />
              <path d={`M${x - 8} 66 L${x + 8} 66`} stroke={C.pele} strokeWidth={5} />
            </g>
          ))}
          <Sobrancelhas inclinacao="alta" />
        </>
      );
    default:
      return (
        <>
          <OlhoAberto x={86} />
          <OlhoAberto x={114} />
          {tipo === "preocupado" && <Sobrancelhas inclinacao="alta" />}
          {tipo === "firme" && <Sobrancelhas inclinacao="brava" />}
        </>
      );
  }
}

function BocaDoJab({ tipo }: { tipo: Boca }) {
  const traco = { stroke: C.olho, strokeWidth: 2.8, fill: "none", strokeLinecap: "round" as const };
  switch (tipo) {
    case "aberta":
      return (
        <>
          <path d="M89 112 Q100 131 111 112 Z" fill="#6b231c" />
          <path d="M93 119 Q100 124 107 119" fill="#ff8a8a" />
        </>
      );
    case "ondulada":
      return <path d="M91 117 Q95.5 112 100 117 Q104.5 122 109 117" {...traco} />;
    case "triste":
      return <path d="M92 119 Q100 112 108 119" {...traco} />;
    case "firme":
      return <path d="M93 115 Q100 119 107 115" {...traco} />;
    default:
      return <path d="M91 114 Q100 122 109 114" {...traco} />;
  }
}

// Casco, rabo, pés e barriga (sem braços nem cabeça): a animação desenha os braços por cima.
export function CorpoDoJab({ escudo = false }: { escudo?: boolean }) {
  return (
    <>
      <path d="M142 172 Q176 180 170 156" stroke={C.faixas} strokeWidth={10} fill="none" strokeLinecap="round" />
      <ellipse cx={76} cy={191} rx={17} ry={9} fill={C.faixas} />
      <ellipse cx={124} cy={191} rx={17} ry={9} fill={C.faixas} />
      {escudo && (
        <>
          <ellipse cx={100} cy={138} rx={63} ry={59} fill="none" stroke={C.azul} strokeWidth={5} opacity={0.9} />
          <ellipse cx={100} cy={138} rx={71} ry={67} fill="none" stroke={C.azul} strokeWidth={2} opacity={0.4} />
        </>
      )}
      <ellipse cx={100} cy={138} rx={55} ry={51} fill={C.casco} />
      <path d="M53 118 Q100 96 147 118" stroke={C.faixas} strokeWidth={4.5} fill="none" />
      <path d="M47 139 Q100 116 153 139" stroke={C.faixas} strokeWidth={4.5} fill="none" />
      <path d="M51 161 Q100 139 149 161" stroke={C.faixas} strokeWidth={4.5} fill="none" />
      <ellipse cx={100} cy={153} rx={30} ry={31} fill={C.barriga} />
      <path
        d="M86 140 Q100 136 114 140 M84 154 Q100 150 116 154 M86 168 Q100 164 114 168"
        stroke="#d6bf9e"
        strokeWidth={2}
        fill="none"
      />
    </>
  );
}

export function CabecaDoJab({ olhos, boca, bochechas = false }: { olhos: Olhos; boca: Boca; bochechas?: boolean }) {
  return (
    <>
      <ellipse cx={76} cy={47} rx={7} ry={11} fill={C.pele} transform="rotate(-28 76 47)" />
      <ellipse cx={76} cy={48} rx={3} ry={6} fill={C.orelha} transform="rotate(-28 76 48)" />
      <ellipse cx={124} cy={47} rx={7} ry={11} fill={C.pele} transform="rotate(28 124 47)" />
      <ellipse cx={124} cy={48} rx={3} ry={6} fill={C.orelha} transform="rotate(28 124 48)" />
      <ellipse cx={100} cy={72} rx={34} ry={29} fill={C.pele} />
      <path d="M68 60 Q100 26 132 60 Q100 47 68 60 Z" fill={C.casco} />
      <path d="M67 56 Q100 42 133 56 L133 65 Q100 51 67 65 Z" fill={C.faixa} />
      <path d="M131 57 L152 49 L147 63 Z" fill={C.faixa} />
      <path d="M131 61 L153 68 L141 74 Z" fill={C.faixaSombra} />
      <OlhosDoJab tipo={olhos} />
      {bochechas && (
        <>
          <circle cx={75} cy={86} r={5.5} fill={C.bochecha} opacity={0.55} />
          <circle cx={125} cy={86} r={5.5} fill={C.bochecha} opacity={0.55} />
        </>
      )}
      <path d="M85 78 Q100 71 115 78 L107 106 Q100 112 93 106 Z" fill={C.focinho} />
      <path d="M92 86 L108 86 M94 94 L106 94" stroke={C.focinhoRisco} strokeWidth={2} strokeLinecap="round" />
      <ellipse cx={100} cy={106} rx={6.5} ry={4.2} fill={C.nariz} />
      <BocaDoJab tipo={boca} />
    </>
  );
}

function EmPe({
  olhos,
  boca,
  luvas: [esquerda, direita],
  bochechas = false,
  escudo = false,
}: {
  olhos: Olhos;
  boca: Boca;
  luvas: readonly [Ponto, Ponto];
  bochechas?: boolean;
  escudo?: boolean;
}) {
  return (
    <>
      <ellipse cx={100} cy={199} rx={54} ry={7} fill="#000" opacity={0.35} />
      <CorpoDoJab escudo={escudo} />
      <Braco de={[64, 122]} ate={esquerda} />
      <Braco de={[136, 122]} ate={direita} />
      <CabecaDoJab olhos={olhos} boca={boca} bochechas={bochechas} />
      <Luva p={esquerda} />
      <Luva p={direita} />
      {escudo && (
        <>
          <path
            d="M158 112 L174 118 L174 132 Q174 144 158 150 Q142 144 142 132 L142 118 Z"
            fill={C.azul}
            stroke="#d6e8ff"
            strokeWidth={2.5}
          />
          <path
            d="M151 131 L156 137 L166 124"
            stroke="#fff"
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </>
  );
}

function Bola() {
  return (
    <>
      <ellipse cx={100} cy={199} rx={56} ry={7} fill="#000" opacity={0.35} />
      <ellipse cx={74} cy={92} rx={8} ry={15} fill={C.pele} transform="rotate(-35 74 92)" />
      <ellipse cx={90} cy={86} rx={8} ry={15} fill={C.pele} transform="rotate(-15 90 86)" />
      <circle cx={102} cy={142} r={58} fill={C.casco} />
      {[
        "M62 100 Q50 142 62 184",
        "M84 86 Q70 142 84 198",
        "M108 84 Q94 142 108 200",
        "M132 90 Q120 142 132 194",
        "M152 108 Q144 142 152 176",
      ].map((d) => (
        <path key={d} d={d} stroke={C.faixas} strokeWidth={4.5} fill="none" />
      ))}
      <path d="M60 128 Q78 120 84 140 Q74 156 58 150 Z" fill={C.pele} />
      <path d="M64 136 Q69 140 74 136" stroke={C.olho} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <ellipse cx={57} cy={146} rx={5} ry={3.5} fill={C.nariz} />
      <path d="M100 100 Q118 92 136 102" stroke={C.faixa} strokeWidth={7} fill="none" strokeLinecap="round" />
      <path d="M138 50 h12 l-12 14 h12" stroke="#b9aa9c" strokeWidth={3.5} fill="none" strokeLinejoin="round" />
      <path d="M158 30 h8 l-8 9 h8" stroke="#b9aa9c" strokeWidth={3} fill="none" opacity={0.7} strokeLinejoin="round" />
    </>
  );
}

function Desenho({ humor }: { humor: Humor }) {
  switch (humor) {
    case "feliz":
      return <EmPe olhos="feliz" boca="sorriso" luvas={[[58, 112], [142, 112]]} bochechas />;
    case "guarda":
      return <EmPe olhos="firme" boca="firme" luvas={[[78, 104], [122, 104]]} />;
    case "comemorando":
      return <EmPe olhos="feliz" boca="aberta" luvas={[[46, 38], [154, 38]]} bochechas />;
    case "preocupado":
      return <EmPe olhos="preocupado" boca="ondulada" luvas={[[84, 130], [116, 130]]} />;
    case "escudo":
      return <EmPe olhos="firme" boca="sorriso" luvas={[[60, 110], [128, 104]]} escudo />;
    case "triste":
      return <EmPe olhos="triste" boca="triste" luvas={[[50, 168], [150, 168]]} />;
    case "dormindo":
      return <Bola />;
  }
}

export function Jab({
  humor,
  tamanho = 120,
  decorativo = false,
  className,
}: {
  humor: Humor;
  tamanho?: number;
  decorativo?: boolean; // quando o texto ao lado já diz tudo
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 210"
      width={tamanho}
      height={Math.round(tamanho * 1.05)}
      className={className}
      {...(decorativo ? { "aria-hidden": true } : { role: "img", "aria-label": `Jab, o tatu, ${ROTULO[humor]}` })}
    >
      <Desenho humor={humor} />
    </svg>
  );
}

// O Jab com um balão de fala ao lado.
export function FalaDoJab({
  humor,
  children,
  tamanho = 96,
}: {
  humor: Humor;
  children: React.ReactNode;
  tamanho?: number;
}) {
  return (
    <div className="flex items-end gap-1.5">
      <Jab humor={humor} tamanho={tamanho} decorativo className="shrink-0" />
      <p className="mb-4 rounded-[18px] rounded-bl-[4px] border border-borda bg-superficie-2 px-3.5 py-3 text-base leading-snug font-semibold">
        {children}
      </p>
    </div>
  );
}

