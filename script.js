const canvas = document.getElementById('curtain-canvas');
const ctx = canvas.getContext('2d');

let width, height;
const curtains = [];

// Configuration for a single, smooth, high-performance cloth
const config = {
    gravity: 0.15,
    friction: 0.98,
    spacing: 30, // Optimized spacing for a seamless single sheet look
    stiffness: 0.8,
    openingSpeed: 0.06,
};

class Point {
    constructor(x, y, pinned = false) {
        this.x = x;
        this.y = y;
        this.oldX = x;
        this.oldY = y;
        this.pinned = pinned;
        this.targetX = x;
        this.targetY = y;
    }

    update() {
        if (this.pinned) {
            this.x += (this.targetX - this.x) * config.openingSpeed;
            this.y += (this.targetY - this.y) * config.openingSpeed;
            return;
        }

        const vx = (this.x - this.oldX) * config.friction;
        const vy = (this.y - this.oldY) * config.friction;

        this.oldX = this.x;
        this.oldY = this.y;

        this.x += vx;
        this.y += vy + config.gravity;
    }
}

class Constraint {
    constructor(p1, p2) {
        this.p1 = p1;
        this.p2 = p2;
        this.length = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    }

    resolve() {
        const dx = this.p2.x - this.p1.x;
        const dy = this.p2.y - this.p1.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0) return;
        const diff = (this.length - dist) / dist * config.stiffness;

        const offsetX = dx * diff * 0.5;
        const offsetY = dy * diff * 0.5;

        if (!this.p1.pinned) {
            this.p1.x -= offsetX;
            this.p1.y -= offsetY;
        }
        if (!this.p2.pinned) {
            this.p2.x += offsetX;
            this.p2.y += offsetY;
        }
    }
}

class SingleCurtain {
    constructor() {
        this.points = [];
        this.constraints = [];
        this.init();
    }

    init() {
        this.points = [];
        this.constraints = [];
        const rows = Math.ceil(height / config.spacing) + 2;
        const cols = Math.ceil(width / config.spacing) + 2;

        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                const px = x * config.spacing;
                const py = y * config.spacing - 30;
                const pinned = y === 0;
                const p = new Point(px, py, pinned);
                this.points.push(p);

                if (x > 0) {
                    this.constraints.push(new Constraint(this.points[this.points.length - 2], p));
                }
                if (y > 0) {
                    this.constraints.push(new Constraint(this.points[this.points.length - cols - 1], p));
                }
            }
        }
    }

    update() {
        // High durability for single sheet stability
        for (let i = 0; i < 6; i++) {
            this.constraints.forEach(c => c.resolve());
        }
        this.points.forEach(p => p.update());
    }

    draw() {
        const rows = Math.ceil(height / config.spacing) + 2;
        const cols = Math.ceil(width / config.spacing) + 2;

        // Draw the curtain as a single mesh of quads to avoid any gaps
        for (let y = 0; y < rows - 1; y++) {
            for (let x = 0; x < cols - 1; x++) {
                const idx = y * cols + x;
                const p1 = this.points[idx];
                const p2 = this.points[idx + 1];
                const p3 = this.points[idx + cols + 1];
                const p4 = this.points[idx + cols];

                // Calculate shading based on horizontal stretch (folds)
                const currentWidth = p2.x - p1.x;
                const ratio = currentWidth / config.spacing;
                const shade = Math.max(0.1, Math.min(1.3, ratio * 1.1));

                // Theatre red with dynamic shading
                const baseR = (x % 2 === 0) ? 110 : 150;
                ctx.fillStyle = `rgb(${Math.floor(baseR * shade)}, ${Math.floor(4 * shade)}, ${Math.floor(10 * shade)})`;

                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.lineTo(p3.x, p3.y);
                ctx.lineTo(p4.x, p4.y);
                ctx.closePath();
                ctx.fill();
            }
        }

        this.drawTrim(cols, rows);
    }

    drawTrim(cols, rows) {
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startIdx = (rows - 2) * cols;
        for (let x = 0; x < cols; x++) {
            const p = this.points[startIdx + x];
            if (x === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
    }

    open() {
        const cols = Math.ceil(width / config.spacing) + 2;
        for (let x = 0; x < cols; x++) {
            const p = this.points[x];
            const ratio = x / cols;
            // Bunch up tightly on the left to reveal from the right
            p.targetX = -120 + (ratio * 100);
            p.targetY = -80 - (ratio * 10);
        }
    }

    close() {
        const cols = Math.ceil(width / config.spacing) + 2;
        for (let x = 0; x < cols; x++) {
            const p = this.points[x];
            p.targetX = x * config.spacing;
            p.targetY = -30;
        }
    }
}

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    curtains.length = 0;
    curtains.push(new SingleCurtain());
}

window.addEventListener('resize', resize);
resize();

function animate() {
    ctx.clearRect(0, 0, width, height);
    curtains.forEach(c => {
        c.update();
        c.draw();
    });
    requestAnimationFrame(animate);
}

animate();

const openBtn = document.getElementById('open-curtains');
const closeBtn = document.getElementById('close-curtains');
const content = document.querySelector('.content');

openBtn.addEventListener('click', () => {
    curtains.forEach(c => c.open());
    openBtn.style.display = 'none';
    setTimeout(() => {
        content.classList.add('active');
    }, 1200);
});

closeBtn.addEventListener('click', () => {
    curtains.forEach(c => c.close());
    content.classList.remove('active');
    setTimeout(() => {
        openBtn.style.display = 'block';
    }, 2000);
});
