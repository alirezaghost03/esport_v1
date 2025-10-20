const canvas = document.querySelector(".canvas");
const ctx = canvas.getContext("2d");

let hue = 0;
class PhysicsObject {
  constructor(x = 0, y = 0) {
    this.x = x;            // موقعیت فعلی X
    this.y = y;            // موقعیت فعلی Y
    this.prevX = null;     // موقعیت قبلی X
    this.prevY = null;     // موقعیت قبلی Y
    this.vx = 0;           // سرعت در X
    this.vy = 0;           // سرعت در Y
    this.ax = 0;           // شتاب در X
    this.ay = 0;           // شتاب در Y
    this.lastTime = null;  // زمان آخرین آپدیت
  }

  // آپدیت با موقعیت جدید
  update(newX, newY) {
    const now = performance.now();

    // ذخیره موقعیت قبلی
    this.prevX = this.x;
    this.prevY = this.y;

    // موقعیت جدید
    this.x = newX;
    this.y = newY;

    // محاسبه سرعت و شتاب اگر قبلا مقدار داشتیم
    if (this.prevX != null && this.prevY != null && this.lastTime != null) {
      const dt = (now - this.lastTime) / 1000; // زمان بر حسب ثانیه

      const prevVx = this.vx;
      const prevVy = this.vy;

      // سرعت
      this.vx = (this.x - this.prevX) / dt;
      this.vy = (this.y - this.prevY) / dt;

      // شتاب
      this.ax = (this.vx - prevVx) / dt;
      this.ay = (this.vy - prevVy) / dt;
    }

    this.lastTime = now;
  }

  // سرعت کل
  get speed() {
    return Math.sqrt(this.vx ** 2 + this.vy ** 2);
  }

  // جهت حرکت بر حسب رادیان
  get direction() {
    return Math.atan2(this.vy, this.vx);
  }

  // جهت حرکت بر حسب درجه
  get directionDeg() {
    return this.direction * (180 / Math.PI);
  }
}
class Particle {
  /**
   * 
   * @param {number} x - موقعیت اولیه X
   * @param {number} y - موقعیت اولیه Y
   * @param {object} options
   *    - shape: تابع رسم (ctx, x, y, radius) 
   *    - physics: boolean، اگر true از PhysicsObject استفاده می‌کنه
   *    - radius: شعاع اولیه برای شکل
   *    - color: رنگ اولیه
   */
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.radius = options.radius || 10;
    this.colorHue = 0;
    this.alpha = 1;
    this.initialLifeTime = options.initialLifeTime || 1;
    this.color = options.color || `hsla(${this.colorHue},100%,50%,${this.alpha})` ,
    this.shape = options.shape || ((ctx, x, y, r) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    });
    this.physicsEnabled = options.physics || false;
    this.physics = this.physicsEnabled ? new PhysicsObject(x, y) : null;
    
    // اگر فیزیک فعال باشه، مقدار اولیه سرعت و جهت هم قابل تنظیمه
    this.vx = options.vx || 0;
    this.vy = options.vy || 0;
    this.lifeTime ;
  }
  
  // صدا زدن این تابع برای آپدیت موقعیت پارتیکل
  update(newX = null, newY = null) {
    
    if (this.physicsEnabled) {
      // اگر پارامتر جدید داده شده، فیزیک آپدیت کن
      if (newX !== null && newY !== null) {
        this.physics.update(newX, newY);
      } else {
        // حرکت بر اساس سرعت
        this.physics.update(this.physics.x + this.vx, this.physics.y + this.vy);
      }
      this.x = this.physics.x;
      this.y = this.physics.y;
    } else {
      // حالت بدون فیزیک
      if (newX !== null) this.x = newX;
      if (newY !== null) this.y = newY;
    }
    
  }
  // رسم پارتیکل
  draw(ctx) {
  ctx.beginPath();
  ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
  ctx.fillStyle = `hsla(${this.colorHue}, 100%, 50%, ${this.alpha})`;
  ctx.fill();
  }

  // تنظیم سرعت دستی
  setVelocity(vx, vy) {
    this.vx = vx;
    this.vy = vy;
    if (this.physicsEnabled) {
      this.physics.vx = vx;
      this.physics.vy = vy;
    }
  }
}

class Shape {
  /**
   * 
   * @param {string} type - نوع شکل: "circle", "rect", "line", "polygon", یا "custom"
   * @param {object} options - تنظیمات شکل
   *    - radius / width / height / points / color / angle / customDraw (برای تابع دلخواه)
   */
  constructor(type = "circle", options = {}) {
    this.type = type;
    this.color = options.color || "white";
    this.radius = options.radius || 10;
    this.width = options.width || 50;
    this.height = options.height || 50;
    this.angle = options.angle || 0; // برای چرخش
    this.points = options.points || []; // برای چندضلعی
    this.customDraw = options.customDraw || null; // تابع رسم دلخواه
  }

  // رسم شکل روی canvas
  draw(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle);

    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;

    switch(this.type) {
      case "circle":
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        break;

      case "rect":
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        break;

      case "line":
        if (this.points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(this.points[0].x, this.points[0].y);
          for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
          }
          ctx.stroke();
        }
        break;

      case "polygon":
        if (this.points.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(this.points[0].x, this.points[0].y);
          for (let i = 1; i < this.points.length; i++) {
            ctx.lineTo(this.points[i].x, this.points[i].y);
          }
          ctx.closePath();
          ctx.fill();
        }
        break;

      case "custom":
        if (this.customDraw && typeof this.customDraw === "function") {
          this.customDraw(ctx);
        }
        break;
    }

    ctx.restore();
  }
}

// اندازه اولیه canvas
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// هنگام تغییر اندازه پنجره، canvas رو آپدیت کن
window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  drawCircle("white", canvas.width/2, canvas.height/2, 50); // رسم دوباره دایره وسط
});

/**
 * رسم دایره با پارامترهای قابل تنظیم
 * @param {string} color - رنگ دایره
 * @param {number} x - مختصات X مرکز دایره
 * @param {number} y - مختصات Y مرکز دایره
 * @param {number} radius - شعاع دایره
 * @param {string} drawType - نوع رسم: "fill" یا "stroke" (default: "fill")
 * @param {number} startAngle - زاویه شروع (default: 0)
 * @param {number} endAngle - زاویه پایان (default: 2*PI)
 */
function drawCircle(
  color, 
  x, 
  y, 
  radius, 
  drawType = "fill", 
  startAngle = 0, 
  endAngle = Math.PI * 2
) {
  ctx.beginPath();
  ctx.arc(x, y, radius, startAngle, endAngle);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  if (drawType === "stroke") {
    ctx.stroke();
  } else {
    ctx.fill();
  }
}
const mouse = new PhysicsObject();
window.addEventListener("mousemove", e => {
  mouse.update(e.clientX, e.clientY);});

// آرایه برای نگهداری پارتیکل‌ها
const particles = [];

// محاسبه سرعت و زاویه پارتیکل بر اساس موس
function getRandomVelocity(baseAngle, baseSpeed, angleSpreadDeg = 0) {
  const angleSpread = angleSpreadDeg * (Math.PI / 180); // تبدیل به رادیان
  const angle = baseAngle + (Math.random() - 0.5) * angleSpread;
  const vx = Math.cos(angle) * baseSpeed;
  const vy = Math.sin(angle) * baseSpeed;
  return { vx, vy };
}
function createParticle(x, y, shape, baseAngle, baseSpeed, randomAngle = 0) {
  const p = new Particle(x, y, {
    shape: shape,
    physics: true
  });

  if (randomAngle !== 0) {
    const { vx, vy } = getRandomVelocity(baseAngle, baseSpeed, randomAngle);
    p.setVelocity(vx, vy);
  } else {
    // سرعت ثابت بدون رندوم
    p.setVelocity(baseSpeed * Math.cos(baseAngle), baseSpeed * Math.sin(baseAngle));
  }

  return p;
}


// تابع برای مدیریت موس و ایجاد پارتیکل
function handleMouseMove(e) {
  
  if (mouse.speed > 800 && mouse.speed < 8000) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    const hue = Math.floor(Math.random() * 90)+180;

    for(let i = 0 ; i <10 ; i++){
      let size = (Math.floor(Math.random() * 100));
      
      const p = createParticle(
      mouse.x,
      mouse.y,
        (ctx, x, y) => new Shape("circle", { radius : size, color: `hsla(${hue},100%,50%,1)` }).draw(ctx, x, y),
      mouse.direction,
      mouse.speed / 2000,270
    );
    p.initialLifeTime = 3;
    p.lifeTime = 3;
    p.colorHue = hue;
    
    particles.push(p);
  }}
}

// اضافه کردن listener
window.addEventListener("mousemove", handleMouseMove);


let lastUpdate = performance.now();

function UPDATE() {
  const now = performance.now();
  const deltaTime = (now - lastUpdate) / 1000; // تبدیل به ثانیه
  lastUpdate = now;
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    
    // حالا عمر رو بر اساس زمان واقعی کم می‌کنیم
    p.lifeTime -= deltaTime;
    
    
    if (p.lifeTime > 0) {
      p.alpha = Math.max(p.lifeTime / p.initialLifeTime, 0);

      p.update();
      p.draw(ctx);
    } else {
      particles.splice(i, 1);
    }
  }

  requestAnimationFrame(UPDATE);
}

requestAnimationFrame(UPDATE);


