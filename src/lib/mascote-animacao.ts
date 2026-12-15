// Movimento do Jab na tela de carregamento. Tudo sai das poses abaixo: a luva fica onde a pose
// diz e o braço é sempre a linha do ombro (que se move com o corpo) até o centro da luva.
// Assim nenhuma peça "solta" do desenho. O componente (JabTreinando) só transforma isso em SVG.

export type Ponto = readonly [number, number];

export type Pose = {
  luvaE: Ponto; // centro da luva esquerda, no desenho todo (viewBox do Jab)
  luvaD: Ponto;
  corpoY: number; // quanto o corpo sobe (negativo) ou desce
  inclina: number; // graus, girando em volta da barriga (100, 160)
  achata: number; // 1 = em pé; menos que 1 = agachado (os pés ficam no chão)
  impactoE?: number; // 0 a 1: risquinhos do soco de esquerda
  impactoD?: number; // 0 a 1: risquinhos do soco de direita
};

// Ombros no desenho parado (os mesmos de EmPe, em Jab.tsx).
export const OMBRO_E: Ponto = [64, 122];
export const OMBRO_D: Ponto = [136, 122];
// Distância do ombro ao centro da luva que ainda parece um braço de verdade.
export const ALCANCE = { min: 10, max: 96 } as const;

const PE: Ponto = [100, 199];
const GIRO: Ponto = [100, 160];

const arredonda = (v: number) => Math.round(v * 100) / 100 || 0;

// Mesma ordem do SVG: achata a partir dos pés, gira em volta da barriga e depois sobe ou desce.
export function noMundo(pose: Pose, [x, y]: Ponto): Ponto {
  const y1 = PE[1] + (y - PE[1]) * pose.achata;
  const a = (pose.inclina * Math.PI) / 180;
  const dx = x - GIRO[0];
  const dy = y1 - GIRO[1];
  const x2 = GIRO[0] + dx * Math.cos(a) - dy * Math.sin(a);
  const y2 = GIRO[1] + dx * Math.sin(a) + dy * Math.cos(a);
  return [arredonda(x2), arredonda(y2 + pose.corpoY)];
}

export function bracoDaPose(pose: Pose, lado: "E" | "D"): { de: Ponto; ate: Ponto } {
  return lado === "E"
    ? { de: noMundo(pose, OMBRO_E), ate: pose.luvaE }
    : { de: noMundo(pose, OMBRO_D), ate: pose.luvaD };
}

// A luva gira para o punho (a faixa branca, desenhada para baixo) ficar virado para o braço.
export function anguloDaLuva(pose: Pose, lado: "E" | "D"): number {
  const { de, ate } = bracoDaPose(pose, lado);
  const paraOOmbro = (Math.atan2(de[1] - ate[1], de[0] - ate[0]) * 180) / Math.PI;
  return arredonda(paraOOmbro - 90);
}

// A sombra no chão alarga quando ele agacha e some um pouco quando ele está pendurado.
export function sombraDaPose(pose: Pose): { rx: number; opacidade: number } {
  const longe = Math.min(1, Math.max(0, -pose.corpoY / 80));
  return {
    rx: arredonda(54 * (1 + (1 - pose.achata) * 0.9) * (1 - longe * 0.3)),
    opacidade: arredonda(0.35 - longe * 0.17),
  };
}

export type Exercicio = {
  nome: "soco" | "barra" | "agachamento";
  duracao: number; // segundos por repetição
  repeticoes: number;
  poses: { t: number; pose: Pose }[]; // t de 0 a 1 dentro da repetição; a última repete a primeira
};

const GUARDA: Pose = { luvaE: [75, 110], luvaD: [125, 110], corpoY: 0, inclina: 0, achata: 1 };
const PENDURADO: Pose = { luvaE: [52, -30], luvaD: [148, -30], corpoY: -60, inclina: 0, achata: 1 };
const EM_PE: Pose = { luvaE: [80, 124], luvaD: [120, 124], corpoY: 0, inclina: 0, achata: 1 };

export const BARRA_Y = -30;

export const EXERCICIOS: Exercicio[] = [
  {
    // Jab de esquerda e direto de direita: o corpo gira e pesa para o lado do soco.
    nome: "soco",
    duracao: 1.6,
    repeticoes: 3,
    poses: [
      { t: 0, pose: GUARDA },
      { t: 0.16, pose: { luvaE: [26, 96], luvaD: [124, 108], corpoY: -2, inclina: -7, achata: 1, impactoE: 1 } },
      { t: 0.34, pose: GUARDA },
      { t: 0.58, pose: { luvaE: [66, 100], luvaD: [176, 94], corpoY: -3, inclina: 9, achata: 1, impactoD: 1 } },
      { t: 0.8, pose: GUARDA },
      { t: 1, pose: GUARDA },
    ],
  },
  {
    // Barra: as luvas não saem da barra; o corpo sobe até o queixo e desce balançando de leve.
    nome: "barra",
    duracao: 1.8,
    repeticoes: 3,
    poses: [
      { t: 0, pose: PENDURADO },
      { t: 0.45, pose: { ...PENDURADO, corpoY: -135, inclina: 1.5 } },
      { t: 0.6, pose: { ...PENDURADO, corpoY: -132, inclina: 1 } },
      { t: 0.85, pose: { ...PENDURADO, inclina: -1.5 } },
      { t: 1, pose: PENDURADO },
    ],
  },
  {
    // Agachamento com as luvas na guarda: desce, segura um instante e sobe.
    nome: "agachamento",
    duracao: 1.7,
    repeticoes: 3,
    poses: [
      { t: 0, pose: EM_PE },
      { t: 0.45, pose: { luvaE: [76, 146], luvaD: [124, 146], corpoY: 0, inclina: 0, achata: 0.82 } },
      { t: 0.6, pose: { luvaE: [76, 145], luvaD: [124, 145], corpoY: 0, inclina: 0, achata: 0.83 } },
      { t: 1, pose: EM_PE },
    ],
  },
];

export type Trilha = {
  nome: Exercicio["nome"];
  tempos: number[]; // 0 a 1 no ciclo inteiro (keyTimes do SVG)
  poses: Pose[];
  opacidade: { tempos: number[]; valores: number[] };
};

const fracao = (v: number) => Math.round(v * 100000) / 100000;

// Um ciclo com todos os exercícios em sequência. Cada trilha cobre o ciclo inteiro (fica na pose
// inicial enquanto o seu exercício não está na tela): assim tudo anda junto, sem descompasso.
export function linhaDoTempo(exercicios: Exercicio[], troca = 0.25): { duracao: number; trilhas: Trilha[] } {
  const duracao = exercicios.reduce((t, e) => t + e.duracao * e.repeticoes, 0);
  let inicio = 0;
  const trilhas = exercicios.map((e): Trilha => {
    const tamanho = e.duracao * e.repeticoes;
    const tempos: number[] = [];
    const poses: Pose[] = [];
    const inicial = e.poses[0].pose;
    const marcar = (t: number, p: Pose) => {
      const f = fracao(t);
      if (tempos.length > 0 && f <= tempos[tempos.length - 1]) return;
      tempos.push(f);
      poses.push(p);
    };
    if (inicio > 0) marcar(0, inicial);
    for (let r = 0; r < e.repeticoes; r++) {
      for (const { t, pose } of e.poses) marcar((inicio + (r + t) * e.duracao) / duracao, pose);
    }
    if (tempos[tempos.length - 1] < 1) marcar(1, inicial);

    const fim = inicio + tamanho;
    // Aparece no começo do seu trecho e some no fim (inclusive na volta do ciclo): o próximo só
    // entra depois. Nunca há dois Jabs juntos na tela, nem um salto de pose à vista.
    const marcos: [number, number][] = [
      [0, 0],
      [inicio, 0],
      [inicio + troca, 1],
      [fim - troca, 1],
      [fim, 0],
      [duracao, 0],
    ];
    const unicos = marcos.filter(([t], i) => i === 0 || t > marcos[i - 1][0]);
    const opacidade = { tempos: unicos.map(([t]) => t / duracao), valores: unicos.map(([, v]) => v) };
    inicio = fim;
    return { nome: e.nome, tempos, poses, opacidade: { tempos: opacidade.tempos.map(fracao), valores: opacidade.valores } };
  });
  return { duracao, trilhas };
}
