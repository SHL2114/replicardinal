/* 01 / PROJEKTER – hver disk har sin egen farve */
const colors = [
    '#252525', '#b54c36', '#527b9c', '#d6c6a9', '#53745b',
    '#d8a43d', '#765b91', '#b87789', '#375b67', '#dedbd2',
    '#8d403b', '#4b5292', '#ce783b', '#799d91', '#a69a86',
    '#344e39', '#bdafce', '#797d83', '#b6b85c', '#713f58'
];
const pad = n => String(n).padStart(2, '0');
const projects = colors.map((color, i) => ({
    name: 'Projekt ' + pad(i + 1),
    color,
    sticker: '#f3efe6',
    ink: '#191919',
    category: '',
    year: '',
    link: '',
    image: '', // Fx assets/images/projekt-01.jpg
    marker: 'Projekt ' + pad(i + 1)
}));
// Eksempler – fjern // foran linjerne, når billederne findes.
// projects[0].image = 'assets/images/projekt-01.jpg';
// projects[0].marker = 'Illustrator';
// projects[0].link = 'projects/illustrator.html';

/* 02 / ANIMATION */
const settings = {
    smoothness: 0.105,
    wheelSensitivity: 260,
    activeScale: 1.09,
    scaleFalloff: 0.075,
    opacityFalloff: 0.09,
    snapDelay: 180
};

/* 03 / HTML-ELEMENTER */
const $ = id => document.getElementById(id);
const rail = $('rail');
const viewport = $('viewport');
const dots = $('dots');
const count = projects.length;
const wrap = n => ((n % count) + count) % count;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let position = 0;
let target = 0;
let selected = -1;
let frame = 0;
let timer;
let drag = null;
let suppressClick = false;

/* 04 / OPRET DISKETTER OG PRIKKER */
rail.replaceChildren();
dots.replaceChildren();
projects.forEach((project, i) => {
    const disk = document.createElement('button');
    disk.type = 'button';
    disk.className = 'disk';
    disk.setAttribute('aria-label', project.name);
    disk.style.setProperty('--disk', project.color);
    disk.style.setProperty('--label', project.sticker);
    disk.style.setProperty('--ink', project.ink);
    disk.innerHTML = '<span class="shell"><span class="emboss">↑</span><span class="metal"><span class="marker-text"></span></span><span class="sticker project-preview"><span class="preview-image"></span><span class="disk-spec"><span class="serial"></span><span class="barcode"></span><span>3.5 / HD</span></span></span><span class="notch"></span><span class="notch right"></span></span>';
 disk.querySelector('.marker-text').innerHTML = `
    <span class="marker-word">PROJEKT</span>
    <span class="marker-number">${pad(i + 1)}</span>
`;
    disk.querySelector('.serial').textContent = 'RC-' + pad(i + 1);
    const preview = disk.querySelector('.preview-image');
    if (project.image) {
        const img = document.createElement('img');
        img.src = project.image;
        img.alt = '';
        img.draggable = false;
        img.addEventListener('error', () => img.remove());
        preview.append(img);
    }
    disk.addEventListener('click', () => {
        if (!suppressClick) choose(i);
    });
    rail.append(disk);
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'dot';
    dot.setAttribute('aria-label', 'Vælg ' + project.name);
    dot.addEventListener('click', () => choose(i));
    dots.append(dot);
});
// Placér diskene individuelt, så de kan flyttes rundt i et loop.
Object.assign(rail.style, { position: 'absolute', left: '50%', transform: 'none', width: '0' });
Array.from(rail.children).forEach(disk => {
    Object.assign(disk.style, { position: 'absolute', left: '0', top: '0' });
});
Object.assign(dots.style, { flexWrap: 'wrap' });

/* 05 / PROJEKTINFORMATION */
function update(i) {
    if (selected === i) return;
    selected = i;
    const project = projects[i];
    $('number').textContent = 'PROJEKT_' + pad(i + 1);
$('project-name').innerHTML = `
    PROJEKT <span class="accent-number">${pad(i + 1)}</span>
`;
    $('category').textContent = project.category;
    $('year').textContent = project.year;
    $('counter').textContent = pad(i + 1) + ' / ' + pad(count);
    const link = $('project-link');
    link.hidden = !project.link;
    if (project.link) link.href = project.link;
    else link.removeAttribute('href');
    Array.from(dots.children).forEach((dot, j) => {
        dot.classList.toggle('active', j === i);
        dot.setAttribute('aria-current', String(j === i));
    });
    Array.from(rail.children).forEach((disk, j) => {
        disk.setAttribute('aria-pressed', String(j === i));
    });
}

/* 06 / UENDELIGT LOOP OG SMOOTH BEVÆGELSE */
function distance(i, center) {
    return wrap(i - center + count / 2) - count / 2;
}
function step() {
    return rail.firstElementChild.offsetWidth + 24;
}

function diskScale(offset) {
    const d = Math.min(3, Math.abs(offset));

    return settings.activeScale - d * settings.scaleFalloff;
}

function diskPosition(offset, width) {
    const gap = 24;
    const direction = Math.sign(offset);
    const distance = Math.abs(offset);

    let x = 0;

    for (let j = 0; j < distance; j++) {
        const fraction = Math.min(1, distance - j);

        const currentWidth = width * diskScale(j);
        const nextWidth = width * diskScale(j + 1);

        x += ((currentWidth + nextWidth) / 2 + gap) * fraction;
    }

    return x * direction;
}

function draw() {
    frame = 0;

    position += (target - position) *
        (reduced.matches ? 1 : drag ? 0.35 : settings.smoothness);

    if (Math.abs(target - position) < 0.001) {
        position = target;
    }

    Array.from(rail.children).forEach((disk, i) => {
        const offset = distance(i, position);
        const d = Math.min(3, Math.abs(offset));
        const scale = diskScale(offset);
        const width = disk.offsetWidth;

        const x = diskPosition(offset, width) - width / 2;

        disk.style.transform =
            `translate3d(${x}px, ${d * 18}px, 0) scale(${scale})`;

        disk.style.opacity =
            1 - d * settings.opacityFalloff;

        disk.style.zIndex =
            String(10 - Math.round(d));
    });

    update(wrap(Math.round(position)));

    if (position !== target) wake();
}
function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
}
function go(n) {
    clearTimeout(timer);
    target = n;
    wake();
}
function choose(i) {
    const center = Math.round(target);
    go(center + distance(i, center));
}

/* 07 / PILE OG MUSEHJUL */
$('prev').addEventListener('click', () => go(Math.round(target) - 1));
$('next').addEventListener('click', () => go(Math.round(target) + 1));
viewport.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!raw) return;
    e.preventDefault();
    const delta = raw * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewport.clientWidth : 1);
    target += delta / settings.wheelSensitivity;
    wake();
    clearTimeout(timer);
    timer = setTimeout(() => go(Math.round(target)), settings.snapDelay);
}, { passive: false });

/* 08 / TRÆK MED MUSEN OG SWIPE */
viewport.style.touchAction = 'pan-y';
viewport.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    clearTimeout(timer);
    suppressClick = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: position, moved: false };
});
viewport.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) {
        drag.moved = true;
        suppressClick = true;
        viewport.setPointerCapture(e.pointerId);
        viewport.classList.add('dragging');
    }
    if (drag.moved) {
        target = drag.start - dx / step();
        wake();
    }
});
function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    viewport.classList.remove('dragging');
    go(Math.round(target));
    setTimeout(() => { suppressClick = false; }, 0);
}
viewport.addEventListener('pointerup', release);
viewport.addEventListener('pointercancel', release);
viewport.addEventListener('pointerleave', e => { if (drag && !drag.moved) release(e); });
viewport.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        go(Math.round(target) + (e.key === 'ArrowRight' ? 1 : -1));
    }
});
window.addEventListener('resize', wake);
draw();
/* 06 / PLACERING AF PROJEKTOVERSKRIFT */

const projectDetail = document.getElementById('detail');
const projectViewport = document.getElementById('viewport');

if (projectDetail && projectViewport) {
    projectViewport.before(projectDetail);
}
/* =================================
   AUTOMATISK PROJEKTANIMATION
================================= */

// Indstillinger

const autoplaySettings = {
    speed: 0.12,
    resumeDelay: 2500
};

let archiveHovered = false;
let autoplayResume = 0;
let autoplayLastTime = 0;


// Pause ved hover

viewport.addEventListener('mouseenter', () => {
    archiveHovered = true;
});

viewport.addEventListener('mouseleave', () => {
    archiveHovered = false;
    autoplayResume =
        performance.now() + autoplaySettings.resumeDelay;
});


// Pause ved brugerinteraktion

function pauseAutoplay() {
    autoplayResume =
        performance.now() + autoplaySettings.resumeDelay;
}

viewport.addEventListener('wheel', pauseAutoplay);
viewport.addEventListener('pointerdown', pauseAutoplay);
viewport.addEventListener('pointerup', pauseAutoplay);

$('prev').addEventListener('click', pauseAutoplay);
$('next').addEventListener('click', pauseAutoplay);
dots.addEventListener('click', pauseAutoplay);


// Automatisk bevægelse

function autoplay(time) {

    const delta = Math.min(
        (time - autoplayLastTime) / 1000,
        0.05
    );

    autoplayLastTime = time;

    if (
        !archiveHovered &&
        !drag &&
        !reduced.matches &&
        !viewport.contains(document.activeElement) &&
        time > autoplayResume
    ) {

        target += autoplaySettings.speed * delta;

        wake();

    }

    requestAnimationFrame(autoplay);
}

requestAnimationFrame(autoplay);

/* =====================================
   AKTIV NAVIGATION VED SCROLL
===================================== */

{
    const navLinks = document.querySelectorAll(
        '.header .nav-link'
    );

    const navSections = document.querySelectorAll(
        '#hjem, #projekter, #om, #kontakt'
    );

    function updateNavigation() {

        let currentSection = 'hjem';

        navSections.forEach(section => {

            const sectionTop = section.offsetTop;

            if (window.scrollY >= sectionTop - 180) {
                currentSection = section.id;
            }

        });

        // Marker kontakt ved bunden af siden

        if (
            window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 10
        ) {
            currentSection = 'kontakt';
        }

        navLinks.forEach(link => {

            const isActive =
                link.getAttribute('href') ===
                '#' + currentSection;

            link.classList.toggle('active', isActive);

            if (isActive) {
                link.setAttribute('aria-current', 'location');
            } else {
                link.removeAttribute('aria-current');
            }

        });
    }

    window.addEventListener(
        'scroll',
        updateNavigation,
        { passive: true }
    );

    window.addEventListener(
        'resize',
        updateNavigation
    );

    updateNavigation();
}
