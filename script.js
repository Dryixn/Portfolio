const carosel = document.querySelector(".more-images-carousel");
const track = carosel.querySelector(".track");
const speed = 60;

document.querySelectorAll('header button[data-target]').forEach(button => {
    button.addEventListener('click', () => {
        const targetId = document.getElementById(button.dataset.target);
        if (targetId){
            targetId.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

document.getElementById('btn-person').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

function montarCarossel() {
    const originais = [...track.children].filter(el => !el.dataset.clone);

    track.replaceChildren(...originais);
    while (track.scrollWidth < carosel.offsetWidth) {
        originais.forEach(el => track.appendChild(clonar(el)));
    }

    [...track.children].forEach(el => track.appendChild(clonar(el)));

    const duration = (track.scrollWidth / 2) / speed;
    track.style.animationDuration = duration + "s";
}

function clonar(el) {
    const c = el.cloneNode(true);
    c.dataset.clone = 'true';
    c.setAttribute('aria-hidden', 'true');
    return c;
}

window.addEventListener("load", montarCarossel);

document.getElementById('year').textContent = new Date().getFullYear();