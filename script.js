document.getElementById("ano-atual").textContent = new Date().getFullYear();

/* ---------- Rolagem suave entre seções ---------- */
/* Pega todas as <section> dentro do <main> + o rodapé, na ordem da página.
   Seções novas entram sozinhas, sem precisar editar esta lista. */
const secoes = [...document.querySelectorAll("main > section, .copyright")];
const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)");

const DURACAO = 1800;      // em ms: aumente para deslizar mais devagar
const PAUSA = 150;         // espera após terminar, evita "pulo duplo"
const MIN_ARRASTO = 40;    // distância mínima do arrasto no celular, em px

/* Áreas interativas onde a rolagem de seção NÃO deve interferir */
const INTERATIVOS = "model-viewer, .faixa, button";

let animando = false;

const suavizar = t => 1 - Math.pow(1 - t, 5);

function alvos() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return secoes.map(s =>
        Math.min(s.getBoundingClientRect().top + window.scrollY, max)
    );
}

function indiceAtual() {
    const pos = window.scrollY;
    return alvos().reduce(
        (melhor, alvo, i, lista) =>
            Math.abs(alvo - pos) < Math.abs(lista[melhor] - pos) ? i : melhor,
        0
    );
}

function irPara(indice) {
    const lista = alvos();
    if (indice < 0 || indice >= lista.length) return;

    const inicio = window.scrollY;
    const distancia = lista[indice] - inicio;
    if (distancia === 0) return;

    animando = true;
    const comeco = performance.now();

    function quadro(agora) {
        const progresso = Math.min((agora - comeco) / DURACAO, 1);
        window.scrollTo({
            top: inicio + distancia * suavizar(progresso),
            behavior: "instant"
        });

        if (progresso < 1) {
            requestAnimationFrame(quadro);
        } else {
            setTimeout(() => (animando = false), PAUSA);
        }
    }
    requestAnimationFrame(quadro);
}

function mover(direcao) {
    if (animando) return;

    const lista = alvos();
    const pos = window.scrollY;
    let i = indiceAtual() + direcao;

    /* pula seções que caem no mesmo ponto da posição atual
       (acontece no fim da página, onde o scroll tem limite) */
    while (i >= 0 && i < lista.length && Math.abs(lista[i] - pos) < 2) {
        i += direcao;
    }
    irPara(i);
}

/* Mouse e touchpad */
window.addEventListener("wheel", e => {
    /* deixa o zoom do modelo 3D e a rolagem horizontal da faixa funcionarem */
    if (e.target.closest("model-viewer")) return;
    if (e.target.closest(".faixa") && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

    e.preventDefault();
    if (Math.abs(e.deltaY) < 4) return;
    mover(Math.sign(e.deltaY));
}, { passive: false });

/* Celular */
let toqueX = 0;
let toqueY = 0;

window.addEventListener("touchstart", e => {
    toqueX = e.touches[0].clientX;
    toqueY = e.touches[0].clientY;
}, { passive: true });

window.addEventListener("touchmove", e => {
    if (e.target.closest(".faixa")) return;   // deixa arrastar a faixa de imagens
    e.preventDefault();
}, { passive: false });

window.addEventListener("touchend", e => {
    if (e.target.closest(".faixa")) return;

    const difY = toqueY - e.changedTouches[0].clientY;
    const difX = toqueX - e.changedTouches[0].clientX;

    /* só troca de seção se o arrasto foi mais vertical que horizontal */
    if (Math.abs(difY) >= MIN_ARRASTO && Math.abs(difY) > Math.abs(difX)) {
        mover(Math.sign(difY));
    }
}, { passive: true });

/* Teclado */
window.addEventListener("keydown", e => {
    /* não interfere em botões (setas dos carrosséis) nem no modelo 3D */
    if (e.target.closest(INTERATIVOS)) return;

    const teclas = {
        ArrowDown: 1, PageDown: 1, " ": 1,
        ArrowUp: -1, PageUp: -1,
    };

    if (e.key === "Home") { e.preventDefault(); irPara(0); }
    else if (e.key === "End") { e.preventDefault(); irPara(secoes.length - 1); }
    else if (e.key in teclas) {
        e.preventDefault();
        mover(e.key === " " && e.shiftKey ? -1 : teclas[e.key]);
    }
});


/* ---------- Carrossel de imagens (seção 2) ---------- */
const faixa = document.querySelector(".carrossel .faixa");
const esqImg = document.querySelector(".carrossel .seta.esquerda");
const dirImg = document.querySelector(".carrossel .seta.direita");

function passo() {
    const img = faixa.querySelector("img");
    return img.getBoundingClientRect().width + 20;   // largura da imagem + gap
}

dirImg.addEventListener("click", () => faixa.scrollBy({ left: passo(), behavior: "smooth" }));
esqImg.addEventListener("click", () => faixa.scrollBy({ left: -passo(), behavior: "smooth" }));


/* ---------- Carrossel 3D (seção 4) ---------- */
const visor = document.getElementById("visor-3d");
const nomeModelo = document.getElementById("nome-modelo");
const contador = document.getElementById("contador-modelo");
const esq3D = document.querySelector(".carrossel3D .seta.esquerda");
const dir3D = document.querySelector(".carrossel3D .seta.direita");
const barra = visor.querySelector(".barra");
const barraBox = visor.querySelector(".carregando");

const modelos = [
    { src: "Modelos 3D/Cinnamoroll.glb",              nome: "Cinnamoroll" },
    { src: "Modelos 3D/Broom.glb",                    nome: "Witch Broom" },
    { src: "Modelos 3D/hello kitty.glb",              nome: "Hello Kitty" },
    { src: "Modelos 3D/Character Colored Witch.glb",  nome: "Character Colorful Witch" },
    { src: "Modelos 3D/dome.glb",                     nome: "Dome" },
    { src: "Modelos 3D/phone.glb",                    nome: "Phone" },
];

let atual = 0;
let iniciado = false;

/* Pré-carrega um arquivo em segundo plano (fica no cache do navegador) */
const preCarregados = new Set();
function preCarregar(i) {
    const idx = (i + modelos.length) % modelos.length;
    const url = modelos[idx].src;
    if (preCarregados.has(url) || idx === atual) return;
    preCarregados.add(url);
    fetch(url).catch(() => preCarregados.delete(url));
}

function mostrar(i) {
    atual = (i + modelos.length) % modelos.length;
    visor.src = modelos[atual].src;
    visor.alt = "Modelo 3D: " + modelos[atual].nome;
    nomeModelo.textContent = modelos[atual].nome;
    contador.textContent = (atual + 1) + " / " + modelos.length;
    barraBox.style.opacity = 1;
}

/* Barra de progresso */
visor.addEventListener("progress", e => {
    const p = e.detail.totalProgress;
    barra.style.width = (p * 100) + "%";
    if (p === 1) barraBox.style.opacity = 0;
});

/* Quando o modelo atual terminar de carregar, baixa o próximo (e o anterior) */
visor.addEventListener("load", () => {
    preCarregar(atual + 1);
    preCarregar(atual - 1);
});

dir3D.addEventListener("click", () => mostrar(atual + 1));
esq3D.addEventListener("click", () => mostrar(atual - 1));

/* Só carrega o primeiro modelo quando a seção estiver perto de aparecer */
const observador = new IntersectionObserver(entradas => {
    if (entradas[0].isIntersecting && !iniciado) {
        iniciado = true;
        mostrar(0);
        observador.disconnect();
    }
}, { rootMargin: "200px" });

observador.observe(document.querySelector(".secao4"));