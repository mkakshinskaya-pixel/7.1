document.addEventListener('DOMContentLoaded', () => {

    // 1. PRELOADER — экран постепенно заполняется водой и пузырьками
    const preloader = document.getElementById('preloader');
    if (preloader) {
        const waterEl = document.getElementById('preloaderWater');
        const pctEl = document.getElementById('preloaderPct');
        let targetProgress = 10;
        let displayedProgress = 0;
        let loadingFinished = document.readyState === 'complete';
        let fontsFinished = !document.fonts;
        const startedAt = performance.now();
        const minimumDisplayTime = 1150;
        let hiding = false;

        window.addEventListener('load', () => {
            loadingFinished = true;
            targetProgress = Math.max(targetProgress, 96);
        }, { once: true });

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                fontsFinished = true;
                targetProgress = 100;
            }).catch(() => {
                fontsFinished = true;
                targetProgress = 100;
            });
        }
        if (loadingFinished) targetProgress = 96;

        let lastTime = 0;
        function animatePreloader(now) {
            const elapsed = now - startedAt;
            if (!loadingFinished) targetProgress = Math.min(88, 10 + elapsed * 0.013);
            else if (!fontsFinished) targetProgress = Math.max(targetProgress, 96);
            else targetProgress = 100;

            const delta = lastTime ? Math.min(40, now - lastTime) : 16;
            lastTime = now;
            const ease = 1 - Math.pow(0.91, delta / 16.67);
            displayedProgress += (targetProgress - displayedProgress) * ease;
            if (targetProgress === 100 && displayedProgress > 99.4) displayedProgress = 100;

            if (waterEl) waterEl.style.height = `${displayedProgress}%`;
            if (pctEl) pctEl.textContent = `${Math.round(displayedProgress)}%`;

            if (displayedProgress === 100 && elapsed >= minimumDisplayTime && !hiding) {
                hiding = true;
                setTimeout(() => {
                    preloader.classList.add('hidden');
                    setTimeout(() => preloader.remove(), 1000);
                }, 280);
                return;
            }
            if (!hiding) requestAnimationFrame(animatePreloader);
        }
        requestAnimationFrame(animatePreloader);

        // Страховка от зависания стороннего ресурса.
        window.setTimeout(() => {
            loadingFinished = true;
            fontsFinished = true;
            targetProgress = 100;
        }, 12000);
    }

    // 2. CUSTOM CURSOR (морская звезда)
    const cursorStar = document.getElementById('cursorStar');
    let mouseX = 0, mouseY = 0, bubbleX = 0, bubbleY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX; mouseY = e.clientY;
    });

    function animateCursor() {
        if (cursorStar) {
            bubbleX += (mouseX - bubbleX) * 0.2;
            bubbleY += (mouseY - bubbleY) * 0.2;
            cursorStar.style.left = bubbleX + 'px';
            cursorStar.style.top = bubbleY + 'px';
        }
        requestAnimationFrame(animateCursor);
    }
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (cursorStar && !isTouchDevice) animateCursor();

    document.addEventListener('mouseover', (e) => {
        if (e.target.closest('a, button, .achievement-card, .kanban-card, .tech-card, .showcase-card')) {
            cursorStar?.classList.add('hover');
        }
    });
    document.addEventListener('mouseout', (e) => {
        if (e.target.closest('a, button, .achievement-card, .kanban-card, .tech-card, .showcase-card')) {
            cursorStar?.classList.remove('hover');
        }
    });

    // 3. NAVIGATION
    const nav = document.getElementById('mainNav');
    if (nav) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 100) nav.classList.add('is-scrolled');
            else nav.classList.remove('is-scrolled');
        });
    }

    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            if (window.scrollY >= sectionTop - 200) current = section.getAttribute('id');
        });
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + current) link.classList.add('active');
        });
    });

    // 4. AOS ANIMATIONS
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('aos-animate'); });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('[data-aos]').forEach(el => observer.observe(el));

    // 5. 3D TILT ДЛЯ КАРТОЧЕК
    document.querySelectorAll('.tech-card').forEach(card => {
        let rafId = null;
        let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
        function loop() {
            currentX += (targetX - currentX) * 0.12;
            currentY += (targetY - currentY) * 0.12;
            card.style.transform = `translateY(${currentX * 8}px) rotateX(${-currentY * 6}deg) rotateY(${currentX * 6}deg)`;
            if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
                rafId = requestAnimationFrame(loop);
            } else { rafId = null; }
        }
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            targetX = (e.clientX - rect.left) / rect.width - 0.5;
            targetY = (e.clientY - rect.top) / rect.height - 0.5;
            card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
            card.style.setProperty('--my', `${e.clientY - rect.top}px`);
            if (!rafId) rafId = requestAnimationFrame(loop);
        });
        card.addEventListener('mouseleave', () => {
            targetX = 0; targetY = 0;
            if (!rafId) rafId = requestAnimationFrame(loop);
        });
    });

    // 6. КАНБАН
       // 6. КАНБАН
    const kanbanColumns = document.querySelectorAll('.kanban-column');
    const allKanbanCards = document.querySelectorAll('.kanban-card');
    let isFlying = false;

    function updateKanbanCounts() {
        document.querySelectorAll('.kanban-column').forEach(col => {
            const count = col.querySelectorAll('.kanban-card').length;
            const countEl = col.querySelector('.kanban-count');
            if (countEl) countEl.textContent = count;
        });
    }

    function nextColumnOf(col) {
        const t = col.dataset.column;
        const nextType = t === 'todo' ? 'progress' : t === 'progress' ? 'done' : 'todo';
        return document.querySelector(`.kanban-column[data-column="${nextType}"]`);
    }

    function moveCardToNextColumn(card) {
        if (isFlying) return;
        const currentColumn = card.closest('.kanban-column');
        const nextColumn = nextColumnOf(currentColumn);
        if (!nextColumn) return;
        isFlying = true;

        const rect = card.getBoundingClientRect();
        const targetRect = nextColumn.querySelector('.kanban-cards').getBoundingClientRect();
        const randomRotate = (Math.random() - 0.5) * 8;

        card.style.position = 'fixed';
        card.style.left = rect.left + 'px';
        card.style.top = rect.top + 'px';
        card.style.width = rect.width + 'px';
        card.style.height = rect.height + 'px';
        card.style.margin = '0';
        card.style.zIndex = '99999';
        card.style.pointerEvents = 'none';
        card.style.transition = 'none';
        card.style.transform = 'translate(0,0) scale(1) rotateZ(0deg)';

        requestAnimationFrame(() => {
            card.style.transition = 'transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.7s ease';
            card.style.transform = `translate(${targetRect.left - rect.left}px, ${targetRect.top - rect.top}px) scale(0.92) rotateZ(${randomRotate}deg)`;
            card.style.opacity = '0.6';
        });

        setTimeout(() => {
            card.style.cssText = '';
            nextColumn.querySelector('.kanban-cards').appendChild(card);
            updateKanbanCounts();
            requestAnimationFrame(() => {
                card.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
                card.style.opacity = '1';
                card.style.transform = 'scale(1)';
                setTimeout(() => {
                    card.style.cssText = '';
                    isFlying = false;
                }, 360);
            });
        }, 720);
    }

    // 5.1 КАРУСЕЛЬ ДОСТИЖЕНИЙ
    const achCards = document.querySelectorAll('.achievement-card');
    const prevBtn = document.getElementById('carouselPrev');
    const nextBtn = document.getElementById('carouselNext');
    const dotsWrap = document.getElementById('carouselDots');
    const viewport = document.getElementById('carouselViewport');
    let achIndex = 0;

    if (achCards.length && dotsWrap) {
        achCards.forEach((_, i) => {
            const dot = document.createElement('button');
            dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
            dot.setAttribute('aria-label', 'Проект ' + (i + 1));
            dot.addEventListener('click', () => goToCard(i));
            dotsWrap.appendChild(dot);
        });
    }

    function renderCarousel() {
        const n = achCards.length;
        achCards.forEach((card, i) => {
            card.classList.remove('is-active', 'is-prev', 'is-next');
            if (i === achIndex) card.classList.add('is-active');
            else if (i === (achIndex - 1 + n) % n) card.classList.add('is-prev');
            else if (i === (achIndex + 1) % n) card.classList.add('is-next');
        });
        if (dotsWrap) {
            [...dotsWrap.children].forEach((d, i) => d.classList.toggle('active', i === achIndex));
        }
    }

    function goToCard(i) {
        achIndex = (i + achCards.length) % achCards.length;
        renderCarousel();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => goToCard(achIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goToCard(achIndex + 1));

    // свайп с драгом на тач-устройствах (телефон и планшет)
    if (viewport) {
        let swiping = false;
        let swipePointer = null;
        let swipeStartX = 0;
        let swipeDx = 0;

        viewport.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse') return; // десктоп листает кнопками/точками
            swiping = true;
            swipePointer = e.pointerId;
            swipeStartX = e.clientX;
            swipeDx = 0;
        });

        viewport.addEventListener('pointermove', (e) => {
            if (!swiping || e.pointerId !== swipePointer) return;
            swipeDx = e.clientX - swipeStartX;
            const card = achCards[achIndex];
            if (!card) return;
            card.style.transition = 'none';
            card.style.transform = `translateX(${swipeDx * 0.55}px) rotate(${swipeDx * 0.012}deg)`;
            card.style.opacity = String(Math.max(0.55, 1 - Math.abs(swipeDx) / 600));
        });

        const endSwipe = (e) => {
            if (!swiping || e.pointerId !== swipePointer) return;
            swiping = false;
            const card = achCards[achIndex];
            if (card) {
                card.style.transition = 'none';
                card.style.transform = '';
                card.style.opacity = '';
                void card.offsetWidth; // сброс без анимации "отскока"
                card.style.transition = '';
            }
            if (Math.abs(swipeDx) > 50) goToCard(achIndex + (swipeDx < 0 ? 1 : -1));
            swipeDx = 0;
        };

        viewport.addEventListener('pointerup', endSwipe);
        viewport.addEventListener('pointercancel', endSwipe);
    }

    // стрелки клавиатуры, когда секция в зоне видимости
    const achSection = document.getElementById('achievements');
    if (achSection) {
        const achObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => { achSection.dataset.inView = entry.isIntersecting ? '1' : '0'; });
        }, { threshold: 0.3 });
        achObserver.observe(achSection);
        document.addEventListener('keydown', (e) => {
            if (achSection.dataset.inView !== '1') return;
            if (e.key === 'ArrowLeft') goToCard(achIndex - 1);
            if (e.key === 'ArrowRight') goToCard(achIndex + 1);
        });
    }

    renderCarousel();

    let draggedCard = null;

    allKanbanCards.forEach(card => {
        card.addEventListener('click', () => {
            if (card.dataset.justDragged === 'true') { card.dataset.justDragged = 'false'; return; }
            moveCardToNextColumn(card);
        });

        card.addEventListener('dragstart', (e) => {
            draggedCard = card;
            card.classList.add('dragging');
            card.dataset.justDragged = 'true';
            e.dataTransfer.effectAllowed = 'move';
            try { e.dataTransfer.setData('text/plain', card.dataset.task || 'task'); } catch (_) {}
        });
        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            draggedCard = null;
            document.querySelectorAll('.kanban-column.drag-over').forEach(c => c.classList.remove('drag-over'));
            setTimeout(() => { card.dataset.justDragged = 'false'; }, 50);
        });
    });

    kanbanColumns.forEach(col => {
        const cardsContainer = col.querySelector('.kanban-cards');

        col.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            col.classList.add('drag-over');
        });
        col.addEventListener('dragleave', (e) => {
            if (!col.contains(e.relatedTarget)) col.classList.remove('drag-over');
        });
        col.addEventListener('drop', (e) => {
            e.preventDefault();
            col.classList.remove('drag-over');
            if (draggedCard && cardsContainer) {
                cardsContainer.appendChild(draggedCard);
                updateKanbanCounts();
                draggedCard.classList.remove('dragging');
            }
        });

        if (cardsContainer) {
            cardsContainer.addEventListener('dragover', (e) => {
                e.preventDefault();
                if (!draggedCard) return;
                const after = getDragAfterElement(cardsContainer, e.clientY);
                if (after == null) cardsContainer.appendChild(draggedCard);
                else cardsContainer.insertBefore(draggedCard, after);
            });
        }
    });

    function getDragAfterElement(container, y) {
        const elements = [...container.querySelectorAll('.kanban-card:not(.dragging)')];
        return elements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) return { offset, element: child };
            return closest;
        }, { offset: Number.NEGATIVE_INFINITY }).element || null;
    }

    // Автоперестановка УДАЛЕНА — задачи двигаются только по клику или drag&drop.
    updateKanbanCounts();
    // 7. SMOOTH SCROLL
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    // 8. ИНТЕРАКТИВНАЯ ВИЗИТКА (полный контроль вращения)
    const businessCard = document.getElementById('businessCard');

    if (businessCard) {
        const scene = businessCard.closest('.business-card-scene');

        let baseRotY = 0;        // анимированный базовый поворот (0 — лицевая, 180 — оборотная)
        let targetBaseRotY = 0;
        let rotX = 0, rotY = 0;  // наклон за курсором
        let isFlipped = false;
        let raf = null;

        let isDragging = false;
        let didDrag = false;
        let suppressClick = false; // защита от повторного срабатывания click после drag
        let dragStartX = 0, dragStartY = 0, dragStartRot = 0, dragStartRotX = 0;
        let velocityY = 0, lastDragRot = 0, lastTime = 0;

        // ближайшее представление target (0 или 180) к текущему baseRotY — чтобы крутить по кратчайшему пути
        function nearestTarget(base, target) {
            let t = target;
            while (t - base > 180) t -= 360;
            while (base - t > 180) t += 360;
            return t;
        }

        function applyTransform() {
            businessCard.style.transform =
                `rotateX(${rotX}deg) rotateY(${baseRotY + rotY}deg)`;
        }

        function tick() {
            const diff = targetBaseRotY - baseRotY;
            if (Math.abs(diff) > 0.1) {
                baseRotY += diff * 0.12;
                applyTransform();
                raf = requestAnimationFrame(tick);
            } else {
                baseRotY = targetBaseRotY;
                applyTransform();
                raf = null;
            }
        }

        function startLoop() {
            if (!raf) raf = requestAnimationFrame(tick);
        }

        function flipToBack(front) {
            isFlipped = !front;
            targetBaseRotY = nearestTarget(baseRotY, isFlipped ? 180 : 0);
            startLoop();
        }

        // Клик — единственное место, где решаем «перевернуть/нет» при обычном нажатии
        businessCard.addEventListener('click', (e) => {
            if (e.target.closest('a, button')) return;
            if (suppressClick || didDrag) {
                suppressClick = false;
                didDrag = false;
                return;
            }
            flipToBack(isFlipped);
        });

        // Наклон за курсором (только когда не тянем)
        if (scene) {
            scene.addEventListener('mousemove', (e) => {
                if (isDragging) return;
                const r = scene.getBoundingClientRect();
                const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
                const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
                rotY = nx * 10;
                rotX = -ny * 6;
                applyTransform();
            });

            scene.addEventListener('mouseleave', () => {
                if (isDragging) return;
                rotY = 0;
                rotX = 0;
                applyTransform();
            });
        }

        businessCard.addEventListener('pointerdown', (e) => {
            if (e.target.closest('a, button')) return;
            isDragging = true;
            didDrag = false;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            dragStartRot = baseRotY + rotY;
            dragStartRotX = rotX;
            lastDragRot = dragStartRot;
            velocityY = 0;
            lastTime = performance.now();
            businessCard.setPointerCapture(e.pointerId);
            businessCard.style.transition = 'none';
            businessCard.style.cursor = 'grabbing';
        });

        businessCard.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - dragStartX;
            const dy = e.clientY - dragStartY;

            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDrag = true;

            const now = performance.now();
            const dt = Math.max(now - lastTime, 1);
            const newRotY = dragStartRot + dx * 0.6;
            velocityY = (newRotY - lastDragRot) / dt * 16;
            lastDragRot = newRotY;
            lastTime = now;

            baseRotY = newRotY;
            rotX = dragStartRotX + dy * 0.3;
            applyTransform();
        });

        function endDrag() {
            if (!isDragging) return;
            isDragging = false;
            businessCard.style.cursor = 'pointer';

            if (didDrag) {
                // Инерция + доводка до ближайшей стороны
                let projected = baseRotY + velocityY * 8;
                projected = ((projected % 360) + 360) % 360;

                const distTo0 = Math.min(projected, 360 - projected);
                const distTo180 = Math.abs(projected - 180);
                const target = distTo180 < distTo0 ? 180 : 0;

                isFlipped = target === 180;
                targetBaseRotY = nearestTarget(baseRotY, target);
                startLoop();
                suppressClick = true; // click после pointerup не должен переключать обратно
            }
        }

        businessCard.addEventListener('pointerup', endDrag);
        businessCard.addEventListener('pointercancel', endDrag);

        applyTransform();
    }

    // 9. ЗВЁЗДНЫЙ ДЫМОК ОТ КУРСОРА (для кнопок)
    function spawnStarSmoke(x, y, intensity) {
        const COLORS = ['#ffe8a3', '#f5c26b', '#d49a3a', '#ffffff', '#00e5ff'];
        const count = intensity || 3;

        for (let i = 0; i < count; i++) {
            const el = document.createElement('span');
            el.className = 'star-smoke' + (Math.random() < 0.35 ? ' spark' : '');
            document.body.appendChild(el);

            const size = 3 + Math.random() * 6;
            const color = COLORS[(Math.random() * COLORS.length) | 0];
            const rise = 50 + Math.random() * 70;
            const drift = (Math.random() - 0.5) * 40;
            const duration = 900 + Math.random() * 700;
            const delay = Math.random() * 120;

            el.style.cssText = `
                left: ${x + (Math.random() - 0.5) * 14}px;
                top: ${y + (Math.random() - 0.5) * 10}px;
                width: ${size}px;
                height: ${size}px;
                background: radial-gradient(circle, ${color} 0%, ${color} 40%, transparent 70%);
                box-shadow: 0 0 ${size * 2.5}px ${color}, 0 0 ${size * 5}px ${color}55;
                --rise: ${rise}px;
                opacity: 0;
                animation: starSmokeRise ${duration}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms forwards;
            `;

            const startTime = performance.now();

            function flicker(now) {
                const t = (now - startTime) / duration;
                if (t >= 1) { el.remove(); return; }
                const flick = 0.6 + Math.sin(now * 0.02 + size * 7) * 0.4;
                el.style.filter = `brightness(${1 + flick * 0.6})`;
                el.style.transform = `translate(calc(-50% + ${drift * t}px), calc(-50% - ${rise * t}px)) scale(${0.3 + t * 1.1})`;
                requestAnimationFrame(flicker);
            }
            requestAnimationFrame(flicker);
        }
    }

    // Привязка дымка к кнопкам hero и contact
    function attachStarSmoke(btn) {
        if (!btn) return;
        let lastSmoke = 0;

        btn.addEventListener('mousemove', (e) => {
            const now = performance.now();
            if (now - lastSmoke < 55) return;
            lastSmoke = now;
            spawnStarSmoke(e.clientX, e.clientY, 2);
        });

        btn.addEventListener('click', (e) => {
            spawnStarSmoke(e.clientX, e.clientY, 10);
        });

        btn.addEventListener('mouseleave', () => {
            const r = btn.getBoundingClientRect();
            spawnStarSmoke(r.left + r.width / 2, r.top + r.height / 2, 4);
        });
    }

    attachStarSmoke(document.getElementById('contactBtn'));
    attachStarSmoke(document.getElementById('heroBtn'));

    // 10. THREE.JS ФОН (пузыри)
    initThreeJS();

    function initThreeJS() {
        const canvas = document.getElementById('bg3d');
        if (!canvas || typeof THREE === 'undefined') return;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const bubbles = [];
        const bubbleGeometry = new THREE.SphereGeometry(1, 32, 32);
        const bubbleCount = window.innerWidth < 768 ? 15 : 40;

        for (let i = 0; i < bubbleCount; i++) {
            const material = new THREE.MeshPhysicalMaterial({
                color: 0x88ccdd,
                transparent: true,
                opacity: 0.3,
                roughness: 0.05,
                metalness: 0.1,
                transmission: 0.95,
                thickness: 0.8,
                clearcoat: 1,
                clearcoatRoughness: 0.1
            });

            const bubble = new THREE.Mesh(bubbleGeometry, material);
            bubble.position.x = (Math.random() - 0.5) * 35;
            bubble.position.y = (Math.random() - 0.5) * 35;
            bubble.position.z = (Math.random() - 0.5) * 20 - 5;

            const scale = Math.random() * 1.2 + 0.3;
            bubble.scale.set(scale, scale, scale);

            bubble.userData = {
                speed: Math.random() * 0.015 + 0.005,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: Math.random() * 0.02 + 0.01
            };

            scene.add(bubble);
            bubbles.push(bubble);
        }

        scene.add(new THREE.AmbientLight(0xffffff, 0.6));
        const pointLight = new THREE.PointLight(0x4A90A4, 2, 100);
        pointLight.position.set(10, 10, 10);
        scene.add(pointLight);
        const pointLight2 = new THREE.PointLight(0xffffff, 1.5, 100);
        pointLight2.position.set(-10, -10, 5);
        scene.add(pointLight2);

        camera.position.z = 12;
        camera.position.y = 2;

        let scrollY = 0;
        window.addEventListener('scroll', () => { scrollY = window.scrollY; });

        function animate() {
            requestAnimationFrame(animate);
            bubbles.forEach(bubble => {
                bubble.position.y += bubble.userData.speed;
                bubble.userData.wobble += bubble.userData.wobbleSpeed;
                bubble.position.x += Math.sin(bubble.userData.wobble) * 0.015;
                if (bubble.position.y > 20) {
                    bubble.position.y = -20;
                    bubble.position.x = (Math.random() - 0.5) * 35;
                }
            });
            camera.position.y = 2 - (scrollY * 0.002);
            camera.position.x = (mouseX / window.innerWidth - 0.5) * 3;
            camera.lookAt(0, -scrollY * 0.002, 0);
            renderer.render(scene, camera);
        }
        animate();

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    // 11. ИНТЕРАКТИВНЫЕ ПУЗЫРИ НА ПЕРЕДНЕМ ФОНЕ
    const glassBubbles = document.querySelectorAll('.glass-bubble');
    glassBubbles.forEach(bubble => {
        bubble.addEventListener('mouseenter', function(e) {
            const rect = this.getBoundingClientRect();
            const bubbleCenterX = rect.left + rect.width / 2;
            const bubbleCenterY = rect.top + rect.height / 2;
            
            const deltaX = bubbleCenterX - e.clientX;
            const deltaY = bubbleCenterY - e.clientY;
            
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            const force = 900; 
            const moveX = (deltaX / distance) * force;
            const moveY = (deltaY / distance) * force;
            
            this.style.transform = `translate(${moveX}px, ${moveY}px) scale(0.3)`;
            this.classList.add('pop-away');
        });
    });


    // 9. BEST PROJECTS — фокус на выбранной фотографии без карусели
    const personalGallery = document.getElementById('personalGallery');
    if (personalGallery) {
        const galleryCards = [...personalGallery.querySelectorAll('.gallery-card')];
        let focusedGalleryCard = null;

        function arrangeGallery(focusedCard) {
            galleryCards.forEach((card, index) => {
                card.classList.remove('is-focused', 'is-left', 'is-right');
                const isFocused = card === focusedCard;
                card.setAttribute('aria-pressed', String(isFocused));
                if (isFocused) {
                    card.classList.add('is-focused');
                } else if (focusedCard) {
                    const focusedIndex = galleryCards.indexOf(focusedCard);
                    const relativePosition = (index - focusedIndex + galleryCards.length) % galleryCards.length;
                    card.classList.add(relativePosition === 1 ? 'is-right' : 'is-left');
                }
            });
            focusedGalleryCard = focusedCard;
        }

        // Делегирование на контейнер: одинаково обрабатывает нажатия по всем трём карточкам.
        personalGallery.addEventListener('click', event => {
            const card = event.target.closest('.gallery-card');
            if (!card || !personalGallery.contains(card)) return;
            arrangeGallery(focusedGalleryCard === card ? null : card);
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && focusedGalleryCard) {
                arrangeGallery(null);
                focusedGalleryCard.focus();
            }
        });

        arrangeGallery(null);
    }

});