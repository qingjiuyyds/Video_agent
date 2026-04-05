// 粒子流星背景效果
class ParticleBackground {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.meteors = [];
        this.init();
    }

    init() {
        // 设置 canvas
        this.canvas.id = 'particle-canvas';
        this.canvas.style.position = 'fixed';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.zIndex = '-1';
        this.canvas.style.pointerEvents = 'none';
        document.body.insertBefore(this.canvas, document.body.firstChild);

        this.resize();
        window.addEventListener('resize', () => this.resize());

        // 创建粒子
        this.createParticles();
        
        // 开始动画
        this.animate();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticles() {
        const particleCount = Math.floor((this.canvas.width * this.canvas.height) / 15000);
        
        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 0.5,
                speedX: (Math.random() - 0.5) * 0.3,
                speedY: (Math.random() - 0.5) * 0.3,
                opacity: Math.random() * 0.5 + 0.2
            });
        }
    }

    createMeteor() {
        // 随机创建流星
        if (Math.random() < 0.02) {
            const startX = Math.random() * this.canvas.width;
            const startY = Math.random() * this.canvas.height * 0.3;
            
            this.meteors.push({
                x: startX,
                y: startY,
                length: Math.random() * 80 + 60,
                speed: Math.random() * 8 + 6,
                angle: Math.PI / 4 + (Math.random() - 0.5) * 0.5,
                opacity: 1,
                width: Math.random() * 2 + 1
            });
        }
    }

    drawParticles() {
        this.particles.forEach(particle => {
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fillStyle = `rgba(200, 200, 220, ${particle.opacity * 0.6})`;
            this.ctx.fill();

            particle.x += particle.speedX;
            particle.y += particle.speedY;

            if (particle.x < 0) particle.x = this.canvas.width;
            if (particle.x > this.canvas.width) particle.x = 0;
            if (particle.y < 0) particle.y = this.canvas.height;
            if (particle.y > this.canvas.height) particle.y = 0;

            particle.opacity += (Math.random() - 0.5) * 0.02;
            particle.opacity = Math.max(0.1, Math.min(0.7, particle.opacity));
        });
    }

    drawMeteors() {
        this.meteors = this.meteors.filter(meteor => {
            const endX = meteor.x + Math.cos(meteor.angle) * meteor.length;
            const endY = meteor.y + Math.sin(meteor.angle) * meteor.length;

            const gradient = this.ctx.createLinearGradient(meteor.x, meteor.y, endX, endY);
            gradient.addColorStop(0, `rgba(220, 220, 240, ${meteor.opacity * 0.8})`);
            gradient.addColorStop(0.5, `rgba(180, 180, 220, ${meteor.opacity * 0.4})`);
            gradient.addColorStop(1, 'rgba(220, 220, 240, 0)');

            this.ctx.beginPath();
            this.ctx.strokeStyle = gradient;
            this.ctx.lineWidth = meteor.width;
            this.ctx.lineCap = 'round';
            this.ctx.moveTo(meteor.x, meteor.y);
            this.ctx.lineTo(endX, endY);
            this.ctx.stroke();

            const glowGradient = this.ctx.createRadialGradient(meteor.x, meteor.y, 0, meteor.x, meteor.y, 6);
            glowGradient.addColorStop(0, `rgba(240, 240, 255, ${meteor.opacity * 0.7})`);
            glowGradient.addColorStop(1, 'rgba(240, 240, 255, 0)');

            this.ctx.beginPath();
            this.ctx.arc(meteor.x, meteor.y, 6, 0, Math.PI * 2);
            this.ctx.fillStyle = glowGradient;
            this.ctx.fill();

            meteor.x += Math.cos(meteor.angle) * meteor.speed;
            meteor.y += Math.sin(meteor.angle) * meteor.speed;
            meteor.opacity -= 0.012;

            return meteor.opacity > 0 && meteor.x < this.canvas.width + 100 && meteor.y < this.canvas.height + 100;
        });
    }

    animate() {
        // 深色背景
        this.ctx.fillStyle = 'rgba(26, 26, 31, 0.15)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawParticles();
        this.createMeteor();
        this.drawMeteors();

        requestAnimationFrame(() => this.animate());
    }
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    new ParticleBackground();
});
