// Jonaki: Blade of the Hills - Zone 1: Misty Foothills (v1)
// 2D pixel metroidvania. Design: docs/jonaki-design.md in the repo.
'use strict';
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W = 960, H = 540, TILE = 32;

// ---- Level: platforms [x,y,w,h] in tiles, y grows downward ----
const P = [
  [0,15,14,2],[15,15,8,2],[24,13,5,1],[30,15,10,2],[34,11,4,1],
  [41,14,4,1],[46,12,5,1],[52,15,9,2],[56,11,4,1],[62,13,4,1],
  [67,15,12,2],[71,11,5,1],[80,14,4,1],[85,12,4,1],[90,15,16,2],
  [94,11,4,1],[100,8,4,1]
];
const SPIKES = [[23,16,1],[40,16,1],[61,16,1],[79,16,1],[89,16,1]];
const LANTERNS = [[2,15],[53,15],[91,15]];
const GOAL = { x: 103 * TILE, y: 12 * TILE };
const SIGNS = [
  [3, 'A/D move - Space jump'],
  [12, 'J to slash. Pogo on enemies!'],
  [32, 'Lanterns are checkpoints'],
  [68, 'Hold K to heal when soul is full'],
  [96, 'The shrine lantern is near']
];
const WORLD_W = 106 * TILE;

const solids = P.map(([x,y,w,h]) => ({x:x*TILE,y:y*TILE,w:w*TILE,h:h*TILE}));
function hitSolid(x,y,w,h){
  for (const s of solids){
    if (x < s.x+s.w && x+w > s.x && y < s.y+s.h && y+h > s.y) return s;
  }
  return null;
}

// ---- State ----
const hero = { x:2*TILE, y:13*TILE, w:22, h:30, vx:0, vy:0, face:1,
  hp:5, maxhp:5, soul:0, shards:0, ground:false, coyote:0, jbuf:0,
  slash:0, slashCd:0, hurt:0, healT:0, dead:0 };
let checkpoint = { x: hero.x, y: hero.y };
let won = false, camX = 0, time = 0;
const keys = {};
const particles = [];
let enemies = [];
function spawnEnemies(){
  enemies = [
    {x:18*TILE,y:14*TILE,min:16*TILE,max:21*TILE},
    {x:35*TILE,y:14*TILE,min:31*TILE,max:38*TILE},
    {x:57*TILE,y:14*TILE,min:53*TILE,max:59*TILE},
    {x:72*TILE,y:14*TILE,min:68*TILE,max:77*TILE},
    {x:95*TILE,y:14*TILE,min:91*TILE,max:99*TILE}
  ].map(e => ({...e,w:30,h:22,vy:0,dir:1,hp:2,hit:0,dead:false}));
}
spawnEnemies();
const msgEl = document.getElementById('msg');
let msgT = 0;
function say(t){ msgEl.textContent = t; msgT = 4; }

// ---- Input ----
addEventListener('keydown', e => {
  if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if (!keys[e.code] && (e.code==='Space'||e.code==='KeyW'||e.code==='ArrowUp')) hero.jbuf = 0.12;
  keys[e.code] = true;
});
addEventListener('keyup', e => { keys[e.code] = false; });
function bindTouch(id, code){
  const el = document.getElementById(id);
  const on = e => { e.preventDefault();
    if (code==='Space' && !keys[code]) hero.jbuf = 0.12;
    keys[code] = true; };
  const off = e => { e.preventDefault(); keys[code] = false; };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
}
bindTouch('t-left','KeyA'); bindTouch('t-right','KeyD');
bindTouch('t-jump','Space'); bindTouch('t-attack','KeyJ');
bindTouch('t-heal','KeyK');
const left  = () => keys.KeyA || keys.ArrowLeft;
const right = () => keys.KeyD || keys.ArrowRight;
const jumpHeld = () => keys.Space || keys.KeyW || keys.ArrowUp;
const attack = () => keys.KeyJ || keys.KeyX;
const heal = () => keys.KeyK || keys.KeyL;

function burst(x,y,color,n=10){
  for (let i=0;i<n;i++) particles.push({x,y,
    vx:(Math.random()-0.5)*260, vy:-Math.random()*220,
    life:0.5+Math.random()*0.4, color});
}
function hurtHero(fromX){
  if (hero.hurt > 0 || hero.dead > 0 || won) return;
  hero.hp--; hero.hurt = 1.1; hero.healT = 0;
  hero.vx = (hero.x < fromX ? -1 : 1) * 240; hero.vy = -260;
  burst(hero.x+11, hero.y+15, '#ff7a7a', 12);
  if (hero.hp <= 0){ hero.dead = 1.2; say('The light fades... back to the lantern.'); }
}
function respawn(){
  hero.x = checkpoint.x; hero.y = checkpoint.y - hero.h;
  hero.vx = hero.vy = 0; hero.hp = hero.maxhp; hero.hurt = 1;
  spawnEnemies();
}

function update(dt){
  time += dt;
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) msgEl.textContent = ''; }
  for (const p of particles){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=500*dt; p.life-=dt; }
  for (let i=particles.length-1;i>=0;i--) if (particles[i].life<=0) particles.splice(i,1);
  if (won) return;
  if (hero.dead > 0){ hero.dead -= dt; if (hero.dead <= 0) respawn(); return; }

  // Heal: hold K with full soul
  if (heal() && hero.soul >= 100 && hero.hp < hero.maxhp && hero.ground){
    hero.healT += dt;
    if (Math.random() < 0.5) burst(hero.x+11, hero.y+26, '#ffe98a', 1);
    if (hero.healT >= 0.9){
      hero.hp++; hero.soul = 0; hero.healT = 0; say('Healed.');
      burst(hero.x+11, hero.y+15, '#ffe98a', 16);
    }
  } else hero.healT = 0;

  // Horizontal movement
  const SPEED = 265, ACC = hero.ground ? 2600 : 1700;
  if (left()){ hero.vx = Math.max(hero.vx - ACC*dt, -SPEED); hero.face = -1; }
  else if (right()){ hero.vx = Math.min(hero.vx + ACC*dt, SPEED); hero.face = 1; }
  else {
    const f = (hero.ground ? 2400 : 300) * dt;
    hero.vx = Math.abs(hero.vx) <= f ? 0 : hero.vx - Math.sign(hero.vx)*f;
  }

  // Jump (coyote + buffer + variable height)
  hero.coyote = hero.ground ? 0.1 : Math.max(0, hero.coyote - dt);
  hero.jbuf = Math.max(0, hero.jbuf - dt);
  if (hero.jbuf > 0 && hero.coyote > 0){
    hero.vy = -620; hero.ground = false; hero.coyote = 0; hero.jbuf = 0;
    burst(hero.x+11, hero.y+hero.h, '#9fb4ff', 5);
  }
  hero.vy += (hero.vy < 0 && jumpHeld() ? 1500 : 2400) * dt;
  hero.vy = Math.min(hero.vy, 820);

  // Move X then Y with collision
  hero.x += hero.vx * dt;
  let s = hitSolid(hero.x, hero.y, hero.w, hero.h);
  if (s){ hero.x = hero.vx > 0 ? s.x - hero.w : s.x + s.w; hero.vx = 0; }
  hero.x = Math.max(0, Math.min(hero.x, WORLD_W - hero.w));
  hero.y += hero.vy * dt;
  hero.ground = false;
  s = hitSolid(hero.x, hero.y, hero.w, hero.h);
  if (s){
    if (hero.vy > 0){ hero.y = s.y - hero.h; hero.ground = true; }
    else if (hero.vy < 0){ hero.y = s.y + s.h; }
    hero.vy = 0;
  }
  if (hero.y > 18*TILE){ hero.hp--; say('You fell. Back to the lantern.');
    if (hero.hp <= 0) hero.hp = hero.maxhp; respawnKeepHp(); return; }

  // Slash
  hero.slashCd = Math.max(0, hero.slashCd - dt);
  hero.slash = Math.max(0, hero.slash - dt);
  hero.hurt = Math.max(0, hero.hurt - dt);
  if (attack() && hero.slashCd <= 0){ hero.slash = 0.16; hero.slashCd = 0.34; }
  const slashBox = hero.slash > 0 ? {
    x: hero.face > 0 ? hero.x + hero.w - 4 : hero.x - 34,
    y: hero.y - 4, w: 38, h: 38 } : null;

  // Spikes
  for (const [sx, sy] of SPIKES){
    const bx = sx*TILE+4, by = sy*TILE+18;
    if (hero.x < bx+24 && hero.x+hero.w > bx && hero.y < by+14 && hero.y+hero.h > by){
      if (slashBox && hero.vy > 0){ hero.vy = -560; }
      else hurtHero(bx + 12);
    }
  }

  // Enemies
  for (const e of enemies){
    if (e.dead) continue;
    e.hit = Math.max(0, e.hit - dt);
    e.x += e.dir * 55 * dt;
    if (e.x < e.min){ e.x = e.min; e.dir = 1; }
    if (e.x > e.max){ e.x = e.max; e.dir = -1; }
    e.vy = Math.min(e.vy + 2000*dt, 700);
    e.y += e.vy * dt;
    const es = hitSolid(e.x, e.y, e.w, e.h);
    if (es && e.vy > 0){ e.y = es.y - e.h; e.vy = 0; }
    if (slashBox && e.hit <= 0 &&
        slashBox.x < e.x+e.w && slashBox.x+slashBox.w > e.x &&
        slashBox.y < e.y+e.h && slashBox.y+slashBox.h > e.y){
      e.hp--; e.hit = 0.35; hero.soul = Math.min(100, hero.soul + 34);
      e.x += hero.face * 14;
      burst(e.x+15, e.y+11, '#c9f2c0', 8);
      if (hero.vy > 60 && hero.y + hero.h < e.y + 16) hero.vy = -540; // pogo
      if (e.hp <= 0){
        e.dead = true; hero.shards += 3;
        burst(e.x+15, e.y+11, '#ffd76a', 18);
        say('+3 shards');
      }
    } else if (hero.x < e.x+e.w && hero.x+hero.w > e.x &&
               hero.y < e.y+e.h && hero.y+hero.h > e.y){
      hurtHero(e.x + 15);
    }
  }

  // Lanterns
  for (const [lx, ly] of LANTERNS){
    const x = lx*TILE, y = ly*TILE;
    if (Math.abs(hero.x - x) < 40 && Math.abs(hero.y + hero.h - y) < 60){
      if (checkpoint.x !== x){ checkpoint = {x, y}; say('Lantern lit. Checkpoint saved.'); }
    }
  }
  // Signs
  for (const [sx, text] of SIGNS){
    if (Math.abs(hero.x - sx*TILE) < 30 && msgT <= 0) say(text);
  }
  // Goal
  if (hero.x + hero.w > GOAL.x && hero.y < GOAL.y + 3*TILE){
    won = true;
    say('Zone 1 clear! The shrine lantern burns again. Shards: ' + hero.shards);
    burst(GOAL.x+16, GOAL.y+40, '#ffd76a', 40);
    try { localStorage.setItem('jonaki-zone1-clear', '1'); } catch(e){}
  }

  camX += ((hero.x + hero.w/2 - W/2) - camX) * Math.min(1, dt*6);
  camX = Math.max(0, Math.min(camX, WORLD_W - W));
}
function respawnKeepHp(){
  const hp = hero.hp; respawn(); hero.hp = hp;
}

// ---- Drawing ----
function px(x,y,w,h,c){ ctx.fillStyle = c; ctx.fillRect(Math.round(x),Math.round(y),w,h); }
function draw(){
  // Sky
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0d1330'); g.addColorStop(0.6,'#1a2450'); g.addColorStop(1,'#2a3568');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  // Moon + stars
  px(790,60,44,44,'#f4ecd0'); px(782,52,60,8,'#f4ecd0'); px(782,104,60,8,'#f4ecd0');
  for (let i=0;i<70;i++){
    const sx = (i*137 - camX*0.1) % W, sy = (i*53) % 240;
    px((sx+W)%W, sy, 2, 2, i%3 ? '#8fa0e0' : '#ffffff');
  }
  // Parallax hills (2 layers)
  for (const [par, base, amp, col] of [[0.25,400,70,'#1c2a52'],[0.5,450,50,'#16224a']]){
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0,H);
    for (let x=0;x<=W;x+=16){
      const wx = x + camX*par;
      ctx.lineTo(x, base - Math.abs(Math.sin(wx*0.004))*amp - Math.sin(wx*0.011)*18);
    }
    ctx.lineTo(W,H); ctx.closePath(); ctx.fill();
  }
  // Fireflies
  for (let i=0;i<26;i++){
    const fx = ((i*211 + Math.sin(time*0.7+i)*30 - camX*0.7) % (W+40) + W+40) % (W+40) - 20;
    const fy = 200 + ((i*67) % 260) + Math.cos(time+i*1.7)*14;
    px(fx, fy, 3, 3, Math.sin(time*3+i) > 0 ? '#ffe98a' : '#8a7a3a');
  }

  ctx.save(); ctx.translate(-Math.round(camX), 0);
  // Platforms: stone with grass top
  for (const s of solids){
    if (s.x + s.w < camX - 40 || s.x > camX + W + 40) continue;
    px(s.x, s.y, s.w, s.h, '#3a4470');
    px(s.x, s.y, s.w, 8, '#57a86b');
    px(s.x, s.y+8, s.w, 3, '#2e7d4f');
    for (let x=s.x+6; x<s.x+s.w-6; x+=26) px(x, s.y+16, 8, 5, '#2c3560');
  }
  // Spikes
  for (const [sx, sy] of SPIKES){
    ctx.fillStyle = '#c8d2f0';
    for (let i=0;i<4;i++){
      const x = sx*TILE + i*8;
      ctx.beginPath(); ctx.moveTo(x, (sy+1)*TILE);
      ctx.lineTo(x+4, sy*TILE+14); ctx.lineTo(x+8, (sy+1)*TILE);
      ctx.closePath(); ctx.fill();
    }
  }
  // Lanterns
  for (const [lx, ly] of LANTERNS){
    const x = lx*TILE+8, y = ly*TILE;
    const lit = checkpoint.x === lx*TILE;
    px(x+6, y-34, 4, 34, '#5a4632');
    px(x, y-48, 16, 16, lit ? '#ffd76a' : '#6a7296');
    px(x+3, y-45, 10, 10, lit ? '#fff3c0' : '#454e78');
    if (lit){ ctx.fillStyle='rgba(255,215,106,0.14)';
      ctx.beginPath(); ctx.arc(x+8,y-40,52,0,7); ctx.fill(); }
  }
  // Goal shrine
  px(GOAL.x-8, GOAL.y+64, 56, 32, '#3a4470');
  px(GOAL.x+8, GOAL.y+10, 24, 54, '#5a4632');
  px(GOAL.x+2, GOAL.y-16, 36, 28, won ? '#ffd76a' : '#8a94c0');
  px(GOAL.x+9, GOAL.y-9, 22, 14, won ? '#fff3c0' : '#454e78');
  ctx.fillStyle='rgba(255,215,106,'+(won?0.22:0.08)+')';
  ctx.beginPath(); ctx.arc(GOAL.x+20, GOAL.y, won?110:60, 0, 7); ctx.fill();

  // Enemies: crawlers
  for (const e of enemies){
    if (e.dead) continue;
    const leg = Math.sin(time*14 + e.x*0.05) > 0 ? 2 : 0;
    px(e.x+2, e.y+16+leg, 6, 6, '#24301e'); px(e.x+22, e.y+16-leg, 6, 6, '#24301e');
    px(e.x, e.y+4, 30, 14, e.hit > 0 ? '#ffffff' : '#3f6b35');
    px(e.x+3, e.y, 24, 6, e.hit > 0 ? '#ffffff' : '#55854a');
    const ex = e.dir > 0 ? e.x+20 : e.x+4;
    px(ex, e.y+8, 6, 6, '#ffdf6b'); px(ex+2, e.y+10, 2, 2, '#101010');
  }

  // Hero: firefly spirit with leaf blade
  if (!(hero.hurt > 0 && Math.floor(time*14) % 2 === 0) && hero.dead <= 0){
    const bob = hero.ground && Math.abs(hero.vx) > 20 ? Math.abs(Math.sin(time*16))*3 : 0;
    const x = hero.x, y = hero.y - bob;
    ctx.fillStyle = 'rgba(255,233,138,0.20)';
    ctx.beginPath(); ctx.arc(x+11, y+14, 34, 0, 7); ctx.fill();
    // cloak
    px(x+3, y+12, 16, 18, '#2e5e8c'); px(x+5, y+26, 12, 4, '#244a70');
    // head
    px(x+4, y, 14, 13, '#f2f6ff');
    const ex = hero.face > 0 ? x+12 : x+6;
    px(ex, y+5, 3, 5, '#141a30');
    // firefly glow on back
    px(x + (hero.face>0?0:18), y+10, 4, 6, '#ffe98a');
    // leaf blade
    if (hero.slash > 0){
      ctx.strokeStyle = '#b8f2a0'; ctx.lineWidth = 5;
      ctx.beginPath();
      const cx = x+11, cy = y+15, a = hero.face > 0 ? -0.9 : Math.PI+0.9;
      ctx.arc(cx, cy, 34, a, a + hero.face*1.9, hero.face < 0);
      ctx.stroke();
    } else {
      const bx = hero.face > 0 ? x+19 : x-6;
      px(bx, y+16, 9, 3, '#7ed492');
    }
  }
  for (const p of particles) px(p.x, p.y, 4, 4, p.color);
  ctx.restore();

  // HUD text on canvas (zone name)
  ctx.fillStyle = 'rgba(232,236,255,0.85)';
  ctx.font = 'bold 17px system-ui';
  ctx.fillText('Zone 1 - Misty Foothills', 14, 26);
  if (won){
    ctx.fillStyle = 'rgba(8,10,26,0.72)'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 40px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Shrine lantern relit!', W/2, H/2 - 16);
    ctx.fillStyle = '#e8ecff'; ctx.font = '20px system-ui';
    ctx.fillText('Zone 1 clear - shards collected: ' + hero.shards, W/2, H/2 + 24);
    ctx.fillText('Bamboo Hollow (Zone 2) is coming next.', W/2, H/2 + 56);
    ctx.textAlign = 'left';
  }
  document.getElementById('hp').textContent =
    'Health: ' + '#'.repeat(Math.max(0,hero.hp)) + '-'.repeat(hero.maxhp-Math.max(0,hero.hp));
  document.getElementById('soul').textContent = 'Soul: ' + Math.floor(hero.soul) + '%';
  document.getElementById('shards').textContent = 'Shards: ' + hero.shards;
}

let last = performance.now();
function frame(now){
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
say('Relight the shrine lantern at the far right.');
requestAnimationFrame(frame);
