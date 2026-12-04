// Elementos da tela que vamos controlar
const telaCanvas = document.getElementById("tela-jogo");
const contexto = telaCanvas.getContext("2d");

const indicadorRodada = document.getElementById("indicador-rodada");
const indicadorPontos = document.getElementById("indicador-pontos");
const nomeLugarEl = document.getElementById("nome-lugar");
const botaoTema = document.getElementById("botao-tema");

const telaInicio = document.getElementById("tela-inicio");
const caixaFeedback = document.getElementById("caixa-feedback");
const tituloFeedback = document.getElementById("titulo-feedback");
const textoFeedback = document.getElementById("texto-feedback");
const telaFim = document.getElementById("tela-fim");
const resumoFinal = document.getElementById("resumo-final");

const botaoComecar = document.getElementById("botao-comecar");
const botaoProximo = document.getElementById("botao-proximo");
const botaoReiniciar = document.getElementById("botao-reiniciar");

// Lista das 10 rodadas (vai ficando mais difícil aos poucos)
const desafios = [
  {
    lugar: "Brasil",
    correta: "Brasília",
    erradas: ["Rio de Janeiro", "São Paulo"],
    explicacao: "Brasília é a capital federal do Brasil desde 1960."
  },
  {
    lugar: "Argentina",
    correta: "Buenos Aires",
    erradas: ["Santiago", "Montevidéu"],
    explicacao: "Buenos Aires fica às margens do Rio da Prata e é a capital da Argentina."
  },
  {
    lugar: "Estado do Amazonas",
    correta: "Manaus",
    erradas: ["Belém", "Porto Velho"],
    explicacao: "Manaus é a capital do Amazonas, no coração da Floresta Amazônica."
  },
  {
    lugar: "França",
    correta: "Paris",
    erradas: ["Londres", "Madri"],
    explicacao: "Paris é a capital da França, famosa pela Torre Eiffel."
  },
  {
    lugar: "Estado da Bahia",
    correta: "Salvador",
    erradas: ["Recife", "Fortaleza"],
    explicacao: "Salvador é a capital da Bahia e foi a primeira capital do Brasil."
  },
  {
    lugar: "Japão",
    correta: "Tóquio",
    erradas: ["Pequim", "Seul"],
    explicacao: "Tóquio é a capital do Japão e uma das maiores metrópoles do mundo."
  },
  {
    lugar: "Estado do Paraná",
    correta: "Curitiba",
    erradas: ["Florianópolis", "Porto Alegre"],
    explicacao: "Curitiba é a capital do Paraná, na Região Sul do Brasil."
  },
  {
    lugar: "Egito",
    correta: "Cairo",
    erradas: ["Nairobi", "Casablanca"],
    explicacao: "O Cairo é a capital do Egito, localizada perto do Rio Nilo."
  },
  {
    lugar: "Canadá",
    correta: "Ottawa",
    erradas: ["Toronto", "Vancouver"],
    explicacao: "Embora Toronto seja maior, Ottawa é a capital oficial do Canadá."
  },
  {
    lugar: "Austrália",
    correta: "Camberra",
    erradas: ["Sydney", "Melbourne"],
    explicacao: "Camberra foi planejada para ser a capital da Austrália entre Sydney e Melbourne."
  }
];

// Configurações do tabuleiro em grade
const tamanhoGrade = 25;
const colunas = telaCanvas.width / tamanhoGrade; // 24 colunas
const linhas = telaCanvas.height / tamanhoGrade;  // 16 linhas

// Variáveis de estado do jogo
let cobrinha = [];
let direcao = { x: 0, y: 0 };
let proximaDirecao = { x: 0, y: 0 };
let aguardandoPrimeiroMovimento = false;
let opcoesNoMapa = [];
let rodadaAtual = 0;
let pontos = 0;
let jogoRodando = false;
let tempoInicio = 0;
let intervaloLoop = null;

// Verifica se o usuário prefere menos animação no sistema
const prefereMenosAnimacao = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- INTEGRAÇÃO COM O PORTAL (Contrato vrgame) ---
function avisarAlturaPortal() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("load", () => {
  window.parent.postMessage({ type: "vrgame:ready" }, "*");
  avisarAlturaPortal();
  desenharCenario();
});

window.addEventListener("resize", avisarAlturaPortal);

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    aplicarTema(dados.theme === "dark");
  }

  if (dados.type === "vrgame:fullscreen") {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }
});

// Alternância de tema claro e escuro
function aplicarTema(escuro) {
  if (escuro) {
    document.body.classList.add("tema-escuro");
    botaoTema.textContent = "Tema Claro";
  } else {
    document.body.classList.remove("tema-escuro");
    botaoTema.textContent = "Tema Escuro";
  }
  desenharJogo();
}

botaoTema.addEventListener("click", () => {
  const estaEscuro = document.body.classList.contains("tema-escuro");
  aplicarTema(!estaEscuro);
});

// --- LÓGICA PRINCIPAL DO JOGO ---
function iniciarJogo() {
  rodadaAtual = 0;
  pontos = 0;
  tempoInicio = Date.now();
  cobrinha = [
    { x: 6, y: 8 },
    { x: 5, y: 8 },
    { x: 4, y: 8 }
  ];

  telaInicio.classList.add("escondido");
  telaFim.classList.add("escondido");
  caixaFeedback.classList.add("escondido");

  prepararRodada();
  avisarAlturaPortal();
}

function prepararRodada() {
  const desafio = desafios[rodadaAtual];
  indicadorRodada.textContent = `Rodada: ${rodadaAtual + 1}/${desafios.length}`;
  indicadorPontos.textContent = `Pontos: ${pontos}`;
  nomeLugarEl.textContent = desafio.lugar;

  // Centraliza a cobrinha parada e espera o jogador apertar uma direção
  const tamanhoAtual = cobrinha.length;
  cobrinha = [];
  for (let i = 0; i < tamanhoAtual; i++) {
    cobrinha.push({ x: Math.max(2, 6 - i), y: 8 });
  }
  direcao = { x: 0, y: 0 };
  proximaDirecao = { x: 0, y: 0 };
  aguardandoPrimeiroMovimento = true;

  // Cria as 3 opções de resposta espalhadas pelo mapa
  const alternativas = [
    { texto: desafio.correta, certa: true },
    { texto: desafio.erradas[0], certa: false },
    { texto: desafio.erradas[1], certa: false }
  ];

  // Embaralha as opções
  alternativas.sort(() => Math.random() - 0.5);

  // Posições fixas bem espaçadas para caber o texto com clareza
  const posicoes = [
    { x: 18, y: 3 },
    { x: 18, y: 12 },
    { x: 11, y: 8 }
  ];

  opcoesNoMapa = alternativas.map((alt, indice) => ({
    texto: alt.texto,
    certa: alt.certa,
    x: posicoes[indice].x,
    y: posicoes[indice].y
  }));

  jogoRodando = true;
  desenharJogo();
  iniciarLoop();
}

function iniciarLoop() {
  clearInterval(intervaloLoop);
  // A velocidade aumenta aos poucos conforme a rodada avança (mais suave se houver preferência por menos animação)
  const velocidadeBase = prefereMenosAnimacao ? 260 : 210;
  const reducaoPorRodada = prefereMenosAnimacao ? 4 : 8;
  const tempoPasso = Math.max(120, velocidadeBase - rodadaAtual * reducaoPorRodada);

  intervaloLoop = setInterval(atualizarJogo, tempoPasso);
}

function atualizarJogo() {
  if (!jogoRodando || aguardandoPrimeiroMovimento) return;

  direcao = proximaDirecao;
  const cabeca = {
    x: cobrinha[0].x + direcao.x,
    y: cobrinha[0].y + direcao.y
  };

  // Atravessa as bordas do mapa-múndi (como um globo!)
  if (cabeca.x < 0) cabeca.x = colunas - 1;
  if (cabeca.x >= colunas) cabeca.x = 0;
  if (cabeca.y < 0) cabeca.y = linhas - 1;
  if (cabeca.y >= linhas) cabeca.y = 0;

  cobrinha.unshift(cabeca);

  // Verifica se a cabeça da cobrinha encostou em alguma capital
  let comeuOpcao = null;
  for (const opcao of opcoesNoMapa) {
    const distanciaX = Math.abs(cabeca.x - opcao.x);
    const distanciaY = Math.abs(cabeca.y - opcao.y);
    if (distanciaX <= 1 && distanciaY <= 0) {
      comeuOpcao = opcao;
      break;
    }
  }

  if (comeuOpcao) {
    jogoRodando = false;
    clearInterval(intervaloLoop);
    tratarResposta(comeuOpcao);
  } else {
    // Remove a ponta da cauda se não comeu nada
    cobrinha.pop();
  }

  desenharJogo();
}

function tratarResposta(opcaoEscolhida) {
  const desafio = desafios[rodadaAtual];

  if (opcaoEscolhida.certa) {
    pontos += 10;
    tituloFeedback.textContent = "Acertou! (+10 pontos)";
    tituloFeedback.style.color = "var(--cor-acerto)";
    textoFeedback.textContent = desafio.explicacao;
  } else {
    // Perde 5 pontos (sem ficar negativo) e remove o crescimento extra
    pontos = Math.max(0, pontos - 5);
    cobrinha.pop();
    tituloFeedback.textContent = `Ops! Você escolheu ${opcaoEscolhida.texto}.`;
    tituloFeedback.style.color = "var(--cor-erro)";
    textoFeedback.textContent = `A capital correta de ${desafio.lugar} é ${desafio.correta}. ${desafio.explicacao}`;
  }

  indicadorPontos.textContent = `Pontos: ${pontos}`;
  caixaFeedback.classList.remove("escondido");
  avisarAlturaPortal();
}

function avancarRodada() {
  caixaFeedback.classList.add("escondido");
  rodadaAtual++;

  if (rodadaAtual >= desafios.length) {
    finalizarJogo();
  } else {
    prepararRodada();
  }
}

function finalizarJogo() {
  jogoRodando = false;
  clearInterval(intervaloLoop);

  const maximo = desafios.length * 10;
  const tempoEmMs = Date.now() - tempoInicio;

  resumoFinal.textContent = `Você conquistou ${pontos} de ${maximo} pontos explorando o mapa-múndi!`;
  telaFim.classList.remove("escondido");

  // Envia resultado final para o portal
  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontos,
      maxScore: maximo,
      timeMs: tempoEmMs,
      detail: { jogo: "geosnake" }
    },
    "*"
  );

  avisarAlturaPortal();
}

// --- DESENHO DO MAPA-MÚNDI, COBRINHA E OPÇÕES ---
function desenharCenario() {
  const estilos = getComputedStyle(document.body);
  const corOceano = estilos.getPropertyValue("--cor-oceano").trim();
  const corContinente = estilos.getPropertyValue("--cor-continente").trim();

  // Fundo do oceano
  contexto.fillStyle = corOceano;
  contexto.fillRect(0, 0, telaCanvas.width, telaCanvas.height);

  // Continentes estilizados no fundo (sem atrapalhar a leitura)
  contexto.fillStyle = corContinente;
  contexto.globalAlpha = 0.45;

  // Américas
  contexto.beginPath();
  contexto.roundRect(45, 45, 95, 110, 20);
  contexto.roundRect(105, 185, 75, 145, 25);
  // Europa e África
  contexto.roundRect(265, 50, 90, 75, 18);
  contexto.roundRect(275, 145, 105, 165, 25);
  // Ásia e Oceania
  contexto.roundRect(380, 55, 165, 130, 25);
  contexto.roundRect(455, 235, 95, 75, 20);
  contexto.fill();

  contexto.globalAlpha = 1;
}

function desenharJogo() {
  desenharCenario();

  const estilos = getComputedStyle(document.body);
  const corCobra = estilos.getPropertyValue("--cor-cobra").trim();
  const corCabeca = estilos.getPropertyValue("--cor-cobra-cabeca").trim();
  const corCartao = estilos.getPropertyValue("--cor-cartao").trim();
  const corTexto = estilos.getPropertyValue("--cor-texto").trim();
  const corDestaque = estilos.getPropertyValue("--cor-destaque").trim();

  // Desenha as opções de capitais no mapa
  contexto.font = "bold 14px system-ui, sans-serif";
  contexto.textAlign = "center";
  contexto.textBaseline = "middle";

  for (const opcao of opcoesNoMapa) {
    const centroX = opcao.x * tamanhoGrade + tamanhoGrade / 2;
    const centroY = opcao.y * tamanhoGrade + tamanhoGrade / 2;
    const larguraTexto = contexto.measureText(opcao.texto).width + 20;
    const alturaCaixa = 28;

    // Etiqueta da capital
    contexto.fillStyle = corCartao;
    contexto.strokeStyle = corDestaque;
    contexto.lineWidth = 2;
    contexto.beginPath();
    contexto.roundRect(
      centroX - larguraTexto / 2,
      centroY - alturaCaixa / 2,
      larguraTexto,
      alturaCaixa,
      8
    );
    contexto.fill();
    contexto.stroke();

    // Nome da capital
    contexto.fillStyle = corTexto;
    contexto.fillText(opcao.texto, centroX, centroY);
  }

  // Desenha a cobrinha
  cobrinha.forEach((parte, indice) => {
    contexto.fillStyle = indice === 0 ? corCabeca : corCobra;
    contexto.beginPath();
    contexto.roundRect(
      parte.x * tamanhoGrade + 2,
      parte.y * tamanhoGrade + 2,
      tamanhoGrade - 4,
      tamanhoGrade - 4,
      6
    );
    contexto.fill();
  });

  // Mostra um aviso discreto enquanto o jogador não aperta a primeira tecla
  if (aguardandoPrimeiroMovimento && jogoRodando) {
    contexto.fillStyle = corCartao;
    contexto.strokeStyle = corDestaque;
    contexto.lineWidth = 2;
    contexto.beginPath();
    contexto.roundRect(140, 345, 320, 36, 10);
    contexto.fill();
    contexto.stroke();

    contexto.fillStyle = corTexto;
    contexto.font = "bold 14px system-ui, sans-serif";
    contexto.fillText("Pressione uma seta para começar a andar", 300, 363);
  }
}

// --- CONTROLES DE TECLADO E BOTÕES ---
function mudarDirecao(novaX, novaY) {
  if (!jogoRodando) return;

  // Se estiver parada no início da rodada, impede ir para a esquerda por cima do próprio corpo
  if (aguardandoPrimeiroMovimento) {
    if (novaX === -1 && novaY === 0) return;
    aguardandoPrimeiroMovimento = false;
    direcao = { x: novaX, y: novaY };
    proximaDirecao = { x: novaX, y: novaY };
    atualizarJogo();
    return;
  }

  // Impede que a cobrinha dê meia-volta por cima dela mesma
  if (direcao.x + novaX === 0 && direcao.y + novaY === 0) return;
  proximaDirecao = { x: novaX, y: novaY };
}

document.addEventListener("keydown", (evento) => {
  if (evento.key === "ArrowUp" || evento.key === "w" || evento.key === "W") {
    evento.preventDefault();
    mudarDirecao(0, -1);
  } else if (evento.key === "ArrowDown" || evento.key === "s" || evento.key === "S") {
    evento.preventDefault();
    mudarDirecao(0, 1);
  } else if (evento.key === "ArrowLeft" || evento.key === "a" || evento.key === "A") {
    evento.preventDefault();
    mudarDirecao(-1, 0);
  } else if (evento.key === "ArrowRight" || evento.key === "d" || evento.key === "D") {
    evento.preventDefault();
    mudarDirecao(1, 0);
  }
});

document.getElementById("btn-cima").addEventListener("click", () => mudarDirecao(0, -1));
document.getElementById("btn-baixo").addEventListener("click", () => mudarDirecao(0, 1));
document.getElementById("btn-esquerda").addEventListener("click", () => mudarDirecao(-1, 0));
document.getElementById("btn-direita").addEventListener("click", () => mudarDirecao(1, 0));

botaoComecar.addEventListener("click", iniciarJogo);
botaoProximo.addEventListener("click", avancarRodada);
botaoReiniciar.addEventListener("click", iniciarJogo);