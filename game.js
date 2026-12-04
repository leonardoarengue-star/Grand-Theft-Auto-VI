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

// Variáveis de estado e animação suave
let cobrinha = [];
let cobrinhaAnterior = [];
let direcao = { x: 0, y: 0 };
let proximaDirecao = { x: 0, y: 0 };
let aguardandoPrimeiroMovimento = false;
let opcoesNoMapa = [];
let particulas = [];
let rodadaAtual = 0;
let pontos = 0;
let jogoRodando = false;
let tempoInicio = 0;
let ultimoPassoTempo = 0;
let tempoGlobal = 0;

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
  requestAnimationFrame(cicloAnimacao);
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
  particulas = [];
  cobrinha = [
    { x: 6, y: 8 },
    { x: 5, y: 8 },
    { x: 4, y: 8 }
  ];

  telaInicio.classList.add("escondido");
  telaFim.classList.add("escondido");
  caixaFeedback.classList.add("escondido");

  // Tira o foco do botão para que o teclado funcione imediatamente
  if (document.activeElement) {
    document.activeElement.blur();
  }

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
  cobrinhaAnterior = cobrinha.map((parte) => ({ ...parte }));
  direcao = { x: 0, y: 0 };
  proximaDirecao = { x: 0, y: 0 };
  aguardandoPrimeiroMovimento = true;

  // Cria as 3 opções de resposta espalhadas pelo mapa
  const alternativas = [
    { texto: desafio.correta, certa: true },
    { texto: desafio.erradas[0], certa: false },
    { texto: desafio.erradas[1], certa: false }
  ];

  alternativas.sort(() => Math.random() - 0.5);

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
}

function obterTempoPasso() {
  const velocidadeBase = prefereMenosAnimacao ? 250 : 190;
  const reducaoPorRodada = prefereMenosAnimacao ? 4 : 7;
  return Math.max(115, velocidadeBase - rodadaAtual * reducaoPorRodada);
}

function darPassoLogico() {
  if (!jogoRodando || aguardandoPrimeiroMovimento) return;

  cobrinhaAnterior = cobrinha.map((parte) => ({ ...parte }));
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
  cobrinhaAnterior.unshift({ ...cobrinhaAnterior[0] });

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
    criarParticulas(
      comeuOpcao.x * tamanhoGrade + tamanhoGrade / 2,
      comeuOpcao.y * tamanhoGrade + tamanhoGrade / 2,
      comeuOpcao.certa ? "#facc15" : "#ef4444"
    );
    tratarResposta(comeuOpcao);
  } else {
    cobrinha.pop();
    cobrinhaAnterior.pop();
  }
}

function criarParticulas(x, y, cor) {
  if (prefereMenosAnimacao) return;
  for (let i = 0; i < 16; i++) {
    const angulo = (Math.PI * 2 * i) / 16;
    const velocidade = 2 + Math.random() * 3;
    particulas.push({
      x,
      y,
      vx: Math.cos(angulo) * velocidade,
      vy: Math.sin(angulo) * velocidade,
      vida: 1,
      cor
    });
  }
}

function tratarResposta(opcaoEscolhida) {
  const desafio = desafios[rodadaAtual];

  if (opcaoEscolhida.certa) {
    pontos += 10;
    tituloFeedback.textContent = "Acertou! (+10 pontos)";
    tituloFeedback.style.color = "var(--cor-acerto)";
    textoFeedback.textContent = desafio.explicacao;
  } else {
    pontos = Math.max(0, pontos - 5);
    cobrinha.pop();
    cobrinhaAnterior.pop();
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

  if (document.activeElement) {
    document.activeElement.blur();
  }

  if (rodadaAtual >= desafios.length) {
    finalizarJogo();
  } else {
    prepararRodada();
  }
}

function finalizarJogo() {
  jogoRodando = false;

  const maximo = desafios.length * 10;
  const tempoEmMs = Date.now() - tempoInicio;

  resumoFinal.textContent = `Você conquistou ${pontos} de ${maximo} pontos explorando o mapa-múndi!`;
  telaFim.classList.remove("escondido");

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

// --- LOOP DE ANIMAÇÃO FLUIDA (ESTILO GOOGLE SNAKE) ---
function cicloAnimacao(agora) {
  tempoGlobal = agora;
  const tempoPasso = obterTempoPasso();

  if (jogoRodando && !aguardandoPrimeiroMovimento) {
    if (agora - ultimoPassoTempo >= tempoPasso) {
      darPassoLogico();
      ultimoPassoTempo = agora;
    }
  } else {
    ultimoPassoTempo = agora;
  }

  const progressoPasso = prefereMenosAnimacao || aguardandoPrimeiroMovimento || !jogoRodando
    ? 1
    : Math.min(1, (agora - ultimoPassoTempo) / tempoPasso);

  desenharJogo(progressoPasso);
  requestAnimationFrame(cicloAnimacao);
}

function desenharCenario() {
  const estilos = getComputedStyle(document.body);
  const corGramaClara = estilos.getPropertyValue("--cor-grama-clara").trim();
  const corGramaEscura = estilos.getPropertyValue("--cor-grama-escura").trim();
  const corContinente = estilos.getPropertyValue("--cor-continente").trim();

  // Tabuleiro quadriculado estilo Google Snake
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      contexto.fillStyle = (l + c) % 2 === 0 ? corGramaClara : corGramaEscura;
      contexto.fillRect(c * tamanhoGrade, l * tamanhoGrade, tamanhoGrade, tamanhoGrade);
    }
  }

  // Continentes suaves no fundo para lembrar o mapa-múndi
  contexto.fillStyle = corContinente;
  contexto.globalAlpha = 0.28;
  contexto.beginPath();
  contexto.roundRect(45, 45, 95, 110, 20);
  contexto.roundRect(105, 185, 75, 145, 25);
  contexto.roundRect(265, 50, 90, 75, 18);
  contexto.roundRect(275, 145, 105, 165, 25);
  contexto.roundRect(380, 55, 165, 130, 25);
  contexto.roundRect(455, 235, 95, 75, 20);
  contexto.fill();
  contexto.globalAlpha = 1;
}

function desenharJogo(progresso) {
  desenharCenario();

  const estilos = getComputedStyle(document.body);
  const corCobra = estilos.getPropertyValue("--cor-cobra").trim();
  const corCobraEscura = estilos.getPropertyValue("--cor-cobra-escura").trim();
  const corCartao = estilos.getPropertyValue("--cor-cartao").trim();
  const corTexto = estilos.getPropertyValue("--cor-texto").trim();
  const corDestaque = estilos.getPropertyValue("--cor-destaque").trim();
  const corPrimaria = estilos.getPropertyValue("--cor-primaria").trim();

  // Animação suave de pulsar nas plaquinhas de capitais
  const pulsar = prefereMenosAnimacao ? 0 : Math.sin(tempoGlobal / 220) * 2;

  contexto.font = "bold 14px system-ui, sans-serif";
  contexto.textAlign = "center";
  contexto.textBaseline = "middle";

  for (const opcao of opcoesNoMapa) {
    const centroX = opcao.x * tamanhoGrade + tamanhoGrade / 2;
    const centroY = opcao.y * tamanhoGrade + tamanhoGrade / 2 + pulsar;
    const larguraTexto = contexto.measureText(opcao.texto).width + 24;
    const alturaCaixa = 30;

    // Sombra suave estilo Google Snake
    contexto.fillStyle = "rgba(0, 0, 0, 0.18)";
    contexto.beginPath();
    contexto.roundRect(
      centroX - larguraTexto / 2,
      centroY - alturaCaixa / 2 + 3,
      larguraTexto,
      alturaCaixa,
      10
    );
    contexto.fill();

    // Etiqueta da capital
    contexto.fillStyle = corCartao;
    contexto.strokeStyle = corDestaque;
    contexto.lineWidth = 2.5;
    contexto.beginPath();
    contexto.roundRect(
      centroX - larguraTexto / 2,
      centroY - alturaCaixa / 2,
      larguraTexto,
      alturaCaixa,
      10
    );
    contexto.fill();
    contexto.stroke();

    // Nome da capital
    contexto.fillStyle = corTexto;
    contexto.fillText(opcao.texto, centroX, centroY);
  }

  // Desenha o corpo contínuo e arredondado da cobrinha (estilo Google Snake)
  if (cobrinha.length > 0) {
    const pontosInterpolados = cobrinha.map((atual, i) => {
      const ant = cobrinhaAnterior[i] || atual;
      if (Math.abs(atual.x - ant.x) > 1 || Math.abs(atual.y - ant.y) > 1) {
        return {
          x: atual.x * tamanhoGrade + tamanhoGrade / 2,
          y: atual.y * tamanhoGrade + tamanhoGrade / 2
        };
      }
      return {
        x: (ant.x + (atual.x - ant.x) * progresso) * tamanhoGrade + tamanhoGrade / 2,
        y: (ant.y + (atual.y - ant.y) * progresso) * tamanhoGrade + tamanhoGrade / 2
      };
    });

    // Desenha cada segmento afinando levemente até a ponta da cauda
    for (let i = pontosInterpolados.length - 1; i >= 0; i--) {
      const ponto = pontosInterpolados[i];
      const fatorTamanho = Math.max(0.55, 1 - i * 0.035);
      const raio = (tamanhoGrade * 0.48) * fatorTamanho;

      contexto.fillStyle = i % 2 === 0 ? corCobra : corCobraEscura;
      contexto.beginPath();
      contexto.arc(ponto.x, ponto.y, raio, 0, Math.PI * 2);
      contexto.fill();
    }

    // Desenha os olhinhos e a linguinha na cabeça da cobrinha
    const cabeca = pontosInterpolados[0];
    const dirOlhar = (direcao.x === 0 && direcao.y === 0) ? { x: 1, y: 0 } : direcao;

    // Linguinha vermelha animada
    if (!prefereMenosAnimacao && Math.sin(tempoGlobal / 140) > 0.2) {
      contexto.strokeStyle = "#ef4444";
      contexto.lineWidth = 2.5;
      contexto.beginPath();
      contexto.moveTo(cabeca.x + dirOlhar.x * 10, cabeca.y + dirOlhar.y * 10);
      contexto.lineTo(cabeca.x + dirOlhar.x * 18, cabeca.y + dirOlhar.y * 18);
      contexto.stroke();
    }

    // Dois olhinhos brancos com pupilas olhando na direção do movimento
    const perpX = -dirOlhar.y;
    const perpY = dirOlhar.x;
    const offsetFrente = 4;
    const offsetLado = 5.5;

    for (const lado of [-1, 1]) {
      const olhoX = cabeca.x + dirOlhar.x * offsetFrente + perpX * offsetLado * lado;
      const olhoY = cabeca.y + dirOlhar.y * offsetFrente + perpY * offsetLado * lado;

      contexto.fillStyle = "#ffffff";
      contexto.beginPath();
      contexto.arc(olhoX, olhoY, 4.5, 0, Math.PI * 2);
      contexto.fill();

      contexto.fillStyle = "#0f172a";
      contexto.beginPath();
      contexto.arc(olhoX + dirOlhar.x * 1.8, olhoY + dirOlhar.y * 1.8, 2.2, 0, Math.PI * 2);
      contexto.fill();
    }
  }

  // Atualiza e desenha partículas de celebração ao comer uma capital
  for (let i = particulas.length - 1; i >= 0; i--) {
    const p = particulas[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vida -= 0.04;

    if (p.vida <= 0) {
      particulas.splice(i, 1);
      continue;
    }

    contexto.globalAlpha = p.vida;
    contexto.fillStyle = p.cor;
    contexto.beginPath();
    contexto.arc(p.x, p.y, 5, 0, Math.PI * 2);
    contexto.fill();
    contexto.globalAlpha = 1;
  }

  // Aviso discreto enquanto espera o primeiro comando da rodada
  if (aguardandoPrimeiroMovimento && jogoRodando) {
    contexto.fillStyle = corCartao;
    contexto.strokeStyle = corPrimaria;
    contexto.lineWidth = 2.5;
    contexto.beginPath();
    contexto.roundRect(120, 345, 360, 36, 12);
    contexto.fill();
    contexto.stroke();

    contexto.fillStyle = corTexto;
    contexto.font = "bold 14px system-ui, sans-serif";
    contexto.fillText("Use ↑ ↓ → ou os botões para começar a andar", 300, 363);
  }
}

// --- CONTROLES DE TECLADO E BOTÕES ---
function mudarDirecao(novaX, novaY) {
  if (!jogoRodando) return;

  if (aguardandoPrimeiroMovimento) {
    // Como a cobrinha começa virada para a direita, bloqueia só a seta da esquerda para não bater no próprio corpo
    if (novaX === -1 && novaY === 0) return;
    aguardandoPrimeiroMovimento = false;
    direcao = { x: novaX, y: novaY };
    proximaDirecao = { x: novaX, y: novaY };
    darPassoLogico();
    ultimoPassoTempo = performance.now();
    return;
  }

  if (direcao.x + novaX === 0 && direcao.y + novaY === 0) return;
  proximaDirecao = { x: novaX, y: novaY };
}

window.addEventListener("keydown", (evento) => {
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