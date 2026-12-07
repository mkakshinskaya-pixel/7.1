/* ============================================================
   Живая 3D-вода прелоадера
   Прозрачное стекло + каустика + блики + пузырьки (canvas)
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    const sphere = document.getElementById('glassSphere');
    const waterEl = document.getElementById('preloaderWater');
    const preloader = document.getElementById('preloader');
    if (!sphere || !waterEl) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'waterCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    sphere.insertBefore(canvas, sphere.firstChild);
    const ctx = canvas.getContext('2d');

    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;

    function resize() {
        const s = sphere.clientWidth || 330;
        W = canvas.width = Math.round(s * DPR);
        H = canvas.height = Math.round(s * DPR);
    }
    resize();
    window.addEventListener('resize', resize);

    // пузырьки внутри воды
    const bubbles = Array.from({ length: 9 }, () => ({
        x: Math.random(),
        r: 1.5 + Math.random() * 3.5,
        speed: 0.4 + Math.random() * 0.9,
        wob: Math.random() * Math.PI * 2,
        wobSpeed: 0.02 + Math.random() * 0.03
    }));

    // каустические блики
    const caustics = Array.from({ length: 14 }, (_, i) => ({
        seed: i * 137.5,
        speed: 0.15 + (i % 5) * 0.06,
        rx: 18 + (i % 4) * 10,
        ry: 8 + (i % 3) * 5
    }));

    let raf = null;
    let running = true;

    function draw(t) {
        if (!running) return;
        const time = t * 0.001;

        // уровень воды (0..1) — синхронно с заполнением сферы
        const fill = Math.min(1, Math.max(0, waterEl.offsetHeight / Math.max(1, sphere.offsetHeight)));
        const waterTop = H * (1 - fill);

        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';

        /* --- тело воды: объём и глубина --- */
        if (fill > 0.01) {
            const grad = ctx.createLinearGradient(0, waterTop, 0, H);
            grad.addColorStop(0, 'rgba(120, 220, 255, 0.10)');
            grad.addColorStop(0.4, 'rgba(40, 150, 200, 0.08)');
            grad.addColorStop(1, 'rgba(10, 60, 100, 0.16)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, waterTop, W, H - waterTop);

            /* --- поверхность: живые волны --- */
            for (let layer = 0; layer < 3; layer++) {
                ctx.beginPath();
                const amp = (3 + layer * 2.2) * DPR;
                const freq = 0.9 + layer * 0.5;
                const phase = time * (1.1 + layer * 0.5) + layer * 2.1;
                ctx.moveTo(0, waterTop);
                for (let x = 0; x <= W; x += 6 * DPR) {
                    const y = waterTop + Math.sin((x / W) * Math.PI * 2 * freq + phase) * amp;
                    ctx.lineTo(x, y);
                }
                ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.22 - layer * 0.06) + ')';
                ctx.lineWidth = (1.4 - layer * 0.3) * DPR;
                ctx.stroke();
            }

            /* --- каустика: пульсирующие блики на дне --- */
            for (const c of caustics) {
                const x = ((c.seed + time * c.speed * 40 * DPR) % (W + 120 * DPR)) - 60 * DPR;
                const y = waterTop + ((c.seed * 1.7 + time * 12 * DPR) % Math.max(1, H - waterTop));
                const pulse = 0.5 + 0.5 * Math.sin(time * 2 + c.seed);
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(1, c.ry / c.rx);
                const g = ctx.createRadialGradient(0, 0, 0, 0, 0, c.rx * DPR);
                g.addColorStop(0, 'rgba(255, 255, 255, ' + (0.05 + pulse * 0.06) + ')');
                g.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, c.rx * DPR, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            /* --- пузырьки внутри воды --- */
            for (const b of bubbles) {
                b.wob += b.wobSpeed;
                const depth = (time * b.speed * 0.06 + b.x) % 1;
                const y = H - depth * Math.max(1, H - waterTop);
                const x = (b.x * W) + Math.sin(b.wob) * 6 * DPR;
                ctx.beginPath();
                ctx.arc(x, y, b.r * DPR, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
                ctx.lineWidth = 1 * DPR;
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(x - b.r * DPR * 0.35, y - b.r * DPR * 0.35, b.r * DPR * 0.3, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
                ctx.fill();
            }
        }

        /* --- стекло: бегущие блики (эффект преломления) --- */
        const sweep = (Math.sin(time * 0.6) * 0.5 + 0.5);
        const g1 = ctx.createLinearGradient(0, 0, W, H * 0.4);
        g1.addColorStop(0, 'rgba(255,255,255,0)');
        g1.addColorStop(Math.min(0.9, 0.2 + sweep * 0.25), 'rgba(255,255,255,0.10)');
        g1.addColorStop(Math.min(1, 0.42 + sweep * 0.25), 'rgba(255,255,255,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);

        const g2 = ctx.createLinearGradient(W, 0, 0, H * 0.3);
        g2.addColorStop(0, 'rgba(160, 230, 255, 0.14)');
        g2.addColorStop(0.5, 'rgba(160, 230, 255, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);

        raf = requestAnimationFrame(draw);
    }

    raf = requestAnimationFrame(draw);

    // остановка после скрытия прелоадера
    const stopObserver = new MutationObserver(() => {
        if (preloader && preloader.classList.contains('hidden')) {
            running = false;
            if (raf) cancelAnimationFrame(raf);
            setTimeout(() => canvas.remove(), 1200);
            stopObserver.disconnect();
        }
    });
    if (preloader) stopObserver.observe(preloader, { attributes: true, attributeFilter: ['class'] });
});