// Jab treinando na tela de carregamento: soco, barra e agachamento, um depois do outro.
// Animação SMIL do próprio SVG (funciona no Chrome, no Android e no Safari do iPhone, sem
// JavaScript): cada peça anda suavemente entre as poses de mascote-animacao.ts.
// Com "reduzir movimento" ligado no celular, aparece o Jab parado na guarda.
import type { ReactNode } from "react";
import { C, CabecaDoJab, CorpoDoJab, Jab, Luva, type Boca, type Olhos } from "@/components/Jab";
import {
  BARRA_Y,
  anguloDaLuva,
  bracoDaPose,
  EXERCICIOS,
  linhaDoTempo,
  sombraDaPose,
  type Pose,
  type Trilha,
} from "@/lib/mascote-animacao";

const LINHA = linhaDoTempo(EXERCICIOS);
const DURACAO = `${LINHA.duracao}s`;
// Acelera e desacelera entre as poses (ease-in-out).
const SUAVE = "0.42 0 0.58 1";

const ROSTO: Record<Trilha["nome"], { olhos: Olhos; boca: Boca }> = {
  soco: { olhos: "firme", boca: "firme" },
  barra: { olhos: "firme", boca: "aberta" },
  agachamento: { olhos: "firme", boca: "sorriso" },
};

function Animar({
  trilha,
  atributo,
  valor,
  tipo,
}: {
  trilha: Trilha;
  atributo: string;
  valor: (p: Pose) => string;
  tipo?: "translate" | "rotate" | "scale";
}) {
  const comum = {
    attributeName: atributo,
    dur: DURACAO,
    repeatCount: "indefinite",
    calcMode: "spline",
    keyTimes: trilha.tempos.join(";"),
    keySplines: Array(trilha.tempos.length - 1).fill(SUAVE).join(";"),
    values: trilha.poses.map(valor).join(";"),
  };
  return tipo ? <animateTransform {...comum} type={tipo} /> : <animate {...comum} />;
}

// O corpo e a cabeça se movem juntos: achata a partir dos pés, gira e sobe (mesma conta de noMundo).
function NoCorpo({ trilha, children }: { trilha: Trilha; children: ReactNode }) {
  const p = trilha.poses[0];
  return (
    <g transform={`translate(0 ${p.corpoY})`}>
      <Animar trilha={trilha} atributo="transform" tipo="translate" valor={(q) => `0 ${q.corpoY}`} />
      <g transform={`rotate(${p.inclina} 100 160)`}>
        <Animar trilha={trilha} atributo="transform" tipo="rotate" valor={(q) => `${q.inclina} 100 160`} />
        <g transform="translate(100 199)">
          <g transform={`scale(1 ${p.achata})`}>
            <Animar trilha={trilha} atributo="transform" tipo="scale" valor={(q) => `1 ${q.achata}`} />
            <g transform="translate(-100 -199)">{children}</g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Braco({ trilha, lado }: { trilha: Trilha; lado: "E" | "D" }) {
  const d = (p: Pose) => {
    const { de, ate } = bracoDaPose(p, lado);
    return `M${de[0]} ${de[1]} L${ate[0]} ${ate[1]}`;
  };
  return (
    <path d={d(trilha.poses[0])} stroke={C.pele} strokeWidth={11} strokeLinecap="round">
      <Animar trilha={trilha} atributo="d" valor={d} />
    </path>
  );
}

function LuvaAnimada({ trilha, lado, impacto }: { trilha: Trilha; lado: "E" | "D"; impacto: boolean }) {
  const centro = (p: Pose) => (lado === "E" ? p.luvaE : p.luvaD);
  const brilho = (p: Pose) => (lado === "E" ? p.impactoE : p.impactoD) ?? 0;
  const [x, y] = centro(trilha.poses[0]);
  const sentido = lado === "E" ? -1 : 1;
  return (
    <g transform={`translate(${x} ${y})`}>
      <Animar trilha={trilha} atributo="transform" tipo="translate" valor={(p) => centro(p).join(" ")} />
      {impacto && (
        <g opacity={brilho(trilha.poses[0])}>
          <Animar trilha={trilha} atributo="opacity" valor={(p) => String(brilho(p))} />
          <path
            d={`M${22 * sentido} -14 l${8 * sentido} -6 M${24 * sentido} 0 h${10 * sentido} M${22 * sentido} 14 l${8 * sentido} 6`}
            stroke={C.luvaBrilho}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
      )}
      {/* O punho (faixa branca) fica virado para o braço. */}
      <g transform={`rotate(${anguloDaLuva(trilha.poses[0], lado)})`}>
        <Animar trilha={trilha} atributo="transform" tipo="rotate" valor={(p) => String(anguloDaLuva(p, lado))} />
        <Luva p={[0, 0]} />
      </g>
    </g>
  );
}

function Exercicio({ trilha }: { trilha: Trilha }) {
  const sombra = sombraDaPose(trilha.poses[0]);
  const { olhos, boca } = ROSTO[trilha.nome];
  return (
    <g opacity={trilha.opacidade.valores[0]}>
      <animate
        attributeName="opacity"
        dur={DURACAO}
        repeatCount="indefinite"
        keyTimes={trilha.opacidade.tempos.join(";")}
        values={trilha.opacidade.valores.join(";")}
      />
      {trilha.nome === "barra" && (
        <path
          d={`M22 ${BARRA_Y} H178 M24 ${BARRA_Y} V204 M176 ${BARRA_Y} V204`}
          stroke={C.faixas}
          strokeWidth={6}
          strokeLinecap="round"
          fill="none"
        />
      )}
      <ellipse cx={100} cy={199} rx={sombra.rx} ry={7} fill="#000" opacity={sombra.opacidade}>
        <Animar trilha={trilha} atributo="rx" valor={(p) => String(sombraDaPose(p).rx)} />
        <Animar trilha={trilha} atributo="opacity" valor={(p) => String(sombraDaPose(p).opacidade)} />
      </ellipse>
      <NoCorpo trilha={trilha}>
        <CorpoDoJab />
      </NoCorpo>
      <Braco trilha={trilha} lado="E" />
      <Braco trilha={trilha} lado="D" />
      <NoCorpo trilha={trilha}>
        <CabecaDoJab olhos={olhos} boca={boca} />
      </NoCorpo>
      <LuvaAnimada trilha={trilha} lado="E" impacto={trilha.nome === "soco"} />
      <LuvaAnimada trilha={trilha} lado="D" impacto={trilha.nome === "soco"} />
    </g>
  );
}

// Cabe o soco esticado dos dois lados e a cabeça acima da barra.
const VIEWBOX = { x: -25, y: -112, largura: 250, altura: 324 };

export function JabTreinando({ tamanho = 180 }: { tamanho?: number }) {
  const altura = Math.round((tamanho * VIEWBOX.altura) / VIEWBOX.largura);
  return (
    <>
      <svg
        viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.largura} ${VIEWBOX.altura}`}
        width={tamanho}
        height={altura}
        aria-hidden="true"
        className="motion-reduce:hidden"
      >
        {LINHA.trilhas.map((t) => (
          <Exercicio key={t.nome} trilha={t} />
        ))}
      </svg>
      <Jab humor="guarda" decorativo tamanho={Math.round(tamanho * 0.7)} className="hidden motion-reduce:block" />
    </>
  );
}
