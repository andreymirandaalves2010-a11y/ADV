/*
 * Estado compartilhado da cena 3D.
 * A camada DOM (intro e coreografia do scroll) escreve em `target`;
 * a Experience lê `target` a cada quadro e amortece os valores (sem saltos).
 */
export const DEFAULT_STATE = {
  visible: 1, // limiar de aparição das partículas (0 = nenhuma, 1 = todas)
  intensity: 1, // brilho global
  orbit: 0, // força das órbitas da introdução
  form: 0, // 0 = poeira livre, 1 = partículas presas à escultura
  dust: 1, // atração para o campo de poeira
  dissolve: 0, // fração de partículas que se solta da escultura
  expand: 0, // empurrão radial (expansão)
  dustSpread: 1, // tamanho do campo de poeira
  noise: 1, // amplitude do movimento orgânico
  sweep: -3, // posição da luz dourada que percorre a estrutura (-3 = desligada)
  autoSweep: 0, // repete a luz periodicamente (estado "vivo")
  draw: 0, // progresso do desenho das linhas luminosas
  lines: 0, // opacidade das linhas
  pointScale: 1,
  dim: 0, // escurecimento do canvas (transição escura)
  camX: 0,
  camY: 0,
  camZ: 8,
  lookX: 0,
  lookY: 0,
  gX: 0,
  gY: 0,
  gS: 1.2,
  gRotY: 0,
  gRotX: 0,
  spin: 0, // amplitude do giro lento da escultura
  interact: 1, // força da interação com o cursor
  bloom: 1,
};

export const sceneStore = {
  mode: 'intro', // 'intro' enquanto a timeline da introdução controla a cena; depois 'live'
  target: { ...DEFAULT_STATE },
  portrait: false,
  ready: false, // a Experience carregou e está desenhando
  failed: false, // WebGL indisponível ou falhou
};

export function setTarget(partial) {
  Object.assign(sceneStore.target, partial);
}
