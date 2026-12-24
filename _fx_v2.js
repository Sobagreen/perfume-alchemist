/* ============================================================================
   _fx_v2.js — visual "juice" upgrades for parfume.html (Three.js r160)
   Paste-ready. Each block is marked with its ONE-LINE integration note.
   Depends only on existing globals: fxWaves/fxSparks/fxSteam/fxGroup/scene/
   camera/dropPool/drops/MATS/GX/GZ/lerp/rand/clamp/addFloat/addWave/burstFx/
   spawnSteam/syncFx/syncSparks/updateFx/glowTexture/dropGroup/forEachModule/
   phase/boost/overheat/score/combo/ORDERS/orderIdx/shake/chime/pluckNote.
   ========================================================================== */

/* ============================================================================
   ITEM 1 — Drop motion trails (fading streak behind each moving drop)
   Approach: per-drop pooled additive sprites (ring buffer) — a short fading
   streak of glow dots that lingers behind a moving drop and fades out.
   ----------------------------------------------------------------------------
   NOTE 1a: REPLACE the existing `makeDropMesh` with the one below.
   NOTE 1b: REPLACE the existing `syncDrops` with the one below, AND in
            `animate()` change the call `syncDrops();` -> `syncDrops(dt);`
   ========================================================================== */
function makeDropMesh(){
  const m=new THREE.Mesh(sphere(0.1,14,14),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:1.8,roughness:0.2}));
  m.visible=false; dropGroup.add(m);
  const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),transparent:true,opacity:0.6,depthWrite:false,blending:THREE.AdditiveBlending}));
  g.scale.set(0.5,0.5,1); g.visible=false; dropGroup.add(g);
  m.userData.glow=g;
  // ---- trail ring buffer (pooled additive sprites) ----
  const TRAIL_N=6, trail=[];
  for(let i=0;i<TRAIL_N;i++){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
    s.scale.set(0.28,0.28,1); s.visible=false; dropGroup.add(s);
    trail.push({s,age:999});
  }
  m.userData.trail=trail; m.userData.trailIdx=0; m.userData.trailLife=0.28;
  return m;
}
function syncDrops(dt){
  while(dropPool.length<drops.length) dropPool.push(makeDropMesh());
  for(let i=0;i<dropPool.length;i++){
    const m=dropPool[i], d=drops[i];
    if(!d){ m.visible=false; m.userData.glow.visible=false; hideDropTrail(m); continue; }
    m.visible=true;
    let x,z;
    if(d.stuck){ x=GX(d.fx); z=GZ(d.fy); }
    else { x=lerp(GX(d.fx),GX(d.tx),d.t); z=lerp(GZ(d.fy),GZ(d.ty),d.t); }
    const bob=Math.sin((d.age||0)*7)*0.03;
    m.position.set(x,0.19+bob,z);
    const c=new THREE.Color(NOTE_HEX[d.type]||0xffffff);
    m.material.emissive.copy(c); m.material.color.copy(c);
    const s=(d.type==='gold'?1.25:1.0); m.scale.setScalar(s);
    const g=m.userData.glow; g.visible=true; g.position.copy(m.position); g.scale.set(0.5*s,0.5*s,1);
    g.material.color.copy(c);
    updateDropTrail(m,c,!d.stuck,dt);
  }
}
function hideDropTrail(m){
  const tr=m.userData.trail; if(!tr) return;
  for(const t of tr){ t.s.visible=false; t.age=999; }
}
function updateDropTrail(m,color,moving,dt){
  const tr=m.userData.trail; if(!tr) return;
  const LIFE=m.userData.trailLife;
  for(const t of tr){
    if(t.age<LIFE){
      t.age+=dt;
      const k=t.age/LIFE;
      t.s.material.opacity=0.5*(1-k);
      t.s.scale.setScalar(0.28*(1+k*0.7));
    } else t.s.visible=false;
  }
  if(moving && dt>0){
    const t=tr[m.userData.trailIdx];
    t.s.visible=true; t.s.position.copy(m.position); t.s.material.color.copy(color);
    t.age=0; t.s.material.opacity=0.5;
    m.userData.trailIdx=(m.userData.trailIdx+1)%tr.length;
  }
}

/* ============================================================================
   ITEM 2 — Billowing steam (rise + drift + growth; brighter under heat/boost)
   ----------------------------------------------------------------------------
   NOTE 2a: REPLACE the existing `spawnSteam` with the one below.
   NOTE 2b: REPLACE the existing `makeSteamSprite` with the one below.
   NOTE 2c: REPLACE the existing `syncFx` with the one in ITEM 4 (it contains
            the new steam render loop).  If you only want steam, copy the steam
            `while(steamPool...)` block from ITEM 4's `syncFx`.
   NOTE 2d: REPLACE the existing `updateFx` with the one in ITEM 4 (it contains
            the new steam motion).  Alternatively swap just the `fxSteam.forEach`
            line in your `updateFx` for the `fxSteam.forEach` line below.
   NOTE 2e: Call `ambientSteam(dt);` inside `updateDistill(dt)` (e.g. right after
            the `forEachModule(...)` module-processing loop).
   ========================================================================== */
function spawnSteam(cx,cy,n,heat=0){
  for(let i=0;i<n;i++){
    fxSteam.push({
      x:cx+rand(-0.2,0.2), z:cy+rand(-0.2,0.2), y:rand(0.3,0.5),
      age:0, ttl:rand(1.4,2.6),
      vx:rand(-0.18,0.18), vz:rand(-0.18,0.18),
      vy:rand(0.5,0.9)+heat*0.7,          // rise speed, boosted by heat
      drift:rand(0,TAU), driftF:rand(0.6,1.4),
      grow:rand(0.9,1.5)+heat*0.4,        // growth factor, boosted by heat
      heat
    });
  }
}
function makeSteamSprite(){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
  sp.userData={}; return sp;
}
function ambientSteam(dt){
  if(phase!=='distill') return;
  const rate=(boost?3.2:0.8)+(overheat>70?2.0:0);
  forEachModule(m=>{
    if(m.type==='burner' && Math.random()<dt*rate) spawnSteam(m.x,m.y,1,overheat/100);
  });
}

/* ============================================================================
   ITEM 4 — Overheat burst feedback: red vignette flash + camera shake
   ----------------------------------------------------------------------------
   NOTE 4a: Call `initVignette();` once, right after `initScene();`.
   NOTE 4b: In `animate()`, right after `syncDrops(dt); syncFx(dt); syncSparks();`,
            add a call:  updateVignette(dt);
   NOTE 4c: In `burst()`, add this line at the top:  flashVignette(1);
   NOTE 4d: REPLACE the existing camera-shake block in `animate()` with the
            `effShake` block at the bottom of this section.
   ========================================================================== */
let vignetteEl=null, vignetteFlash=0;
function initVignette(){
  vignetteEl=document.createElement('div');
  vignetteEl.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;opacity:0;'+
    'background:radial-gradient(ellipse at center, rgba(255,60,40,0) 38%, rgba(255,60,40,0.6) 100%);';
  document.getElementById('stage').appendChild(vignetteEl);
}
function flashVignette(strength=1){ vignetteFlash=Math.min(1,vignetteFlash+strength); }
function updateVignette(dt){
  if(!vignetteEl) return;
  const ambient=overheat>70?clamp((overheat-70)/30,0,1):0;  // red creeps in as we overheat
  vignetteFlash=Math.max(ambient, vignetteFlash-dt*2.0);
  vignetteEl.style.opacity=vignetteFlash.toFixed(3);
}
// --- replace in animate() ---
//   const effShake=Math.max(shake, overheat>70?(overheat-70)*0.14:0);
//   if(effShake>0){ camera.position.x=4+rand(-effShake,effShake)*0.02; camera.position.y=15+rand(-effShake,effShake)*0.02; camera.lookAt(0,-0.3,0); }
//   else { camera.position.set(4,15,17); camera.lookAt(0,-0.3,0); }

/* ============================================================================
   ITEM 4 (continued) + ITEM 2 — full replacement for `syncFx` and `updateFx`
   (these two functions swallow the old float/steam/wave handling and add the
   new billowing steam; ITEM 2's NOTE 2c/2d point here)
   ----------------------------------------------------------------------------
   NOTE 2c/2d: REPLACE the existing `syncFx(dt)` and `updateFx(dt)` with these.
   ========================================================================== */
function syncFx(dt){
  while(spritePool.length<floats.length){ spritePool.push(makeFloatSprite()); fxGroup.add(spritePool[spritePool.length-1]); }
  for(let i=0;i<spritePool.length;i++){
    const sp=spritePool[i], f=floats[i];
    if(!f){ sp.visible=false; continue; }
    sp.visible=true;
    sp.position.set(GX(f.cx),0.5+f.age*0.9,GZ(f.cy));
    drawFloatSprite(sp,f.text,f.color);
    sp.material.opacity=1-f.age/f.ttl;
    sp.scale.set(0.9*f.scale,0.34*f.scale,1);
  }
  // ---- billowing steam ----
  while(steamPool.length<fxSteam.length){ steamPool.push(makeSteamSprite()); fxGroup.add(steamPool[steamPool.length-1]); }
  const steamVis=(boost?1.5:1)*(overheat>70?1.6:1);
  for(let i=0;i<steamPool.length;i++){
    const sp=steamPool[i], s=fxSteam[i];
    if(!s){ sp.visible=false; continue; }
    sp.visible=true;
    const k=s.age/s.ttl;
    sp.position.set(GX(s.x),s.y,GZ(s.z));
    sp.material.opacity=0.3*(1-k)*steamVis*(0.7+s.heat*0.6);
    const sc=(0.4+k*0.9)*s.grow;
    sp.scale.set(sc,sc,1);
    sp.material.color.set(overheat>70?0xffb088:0x9fd4e8);
  }
  for(const w of fxWaves){ const r=lerp(0.1,1.6,w.age/w.ttl);
    if(!w.mesh){ w.mesh=new THREE.Mesh(new THREE.RingGeometry(r,r+0.05,32),new THREE.MeshBasicMaterial({color:w.color,transparent:true,opacity:0.7,side:THREE.DoubleSide}));
      w.mesh.rotation.x=-Math.PI/2; w.mesh.position.set(GX(w.cx),0.02,GZ(w.cy)); fxGroup.add(w.mesh); }
    w.mesh.scale.setScalar(r/1.6); w.mesh.material.opacity=(1-w.age/w.ttl)*0.7; }
}
function updateFx(dt){
  floats.forEach(f=>f.age+=dt); floats=floats.filter(f=>f.age<f.ttl);
  fxWaves.forEach(w=>w.age+=dt);
  const deadWaves=fxWaves.filter(w=>w.age>=w.ttl);
  deadWaves.forEach(w=>{ if(w.mesh) fxGroup.remove(w.mesh); });
  fxWaves=fxWaves.filter(w=>w.age<w.ttl);
  fxSparks.forEach(s=>{ s.age+=dt; s.vy-=3*dt; s.x+=s.vx*dt; s.y+=s.vy*dt; s.z+=s.vz*dt; });
  fxSparks=fxSparks.filter(s=>s.age<s.ttl);
  // ---- billowing steam: rise + sinusoidal drift ----
  fxSteam.forEach(s=>{ s.age+=dt; s.y+=s.vy*dt;
    s.x+=(s.vx+Math.sin(s.age*s.driftF+s.drift)*0.15)*dt;
    s.z+=(s.vz+Math.cos(s.age*s.driftF+s.drift)*0.15)*dt; });
  fxSteam=fxSteam.filter(s=>s.age<s.ttl);
  shake=Math.max(0,shake-dt*40);
}

/* ============================================================================
   ITEM 5 — Extra pop on combo milestones (every 5 combo: bigger burst + flash)
   ----------------------------------------------------------------------------
   NOTE 5: Called automatically by `updateFlaskVisuals` (ITEM 3), so no separate
           paste is needed — just make sure ITEM 3 is wired in.
   ========================================================================== */
function comboPop(m){
  if(combo>0 && combo%5===0 && combo!==m.state.lastPop){
    m.state.lastPop=combo;
    const big=Math.min(combo,25)/5;
    for(let i=0;i<3;i++) burstFx(m.x,m.y,[0xffd75e,0x7fd4ff,0xb48cff][i%3]);
    addWave(m.x,m.y,0xffd75e);
    shake=Math.min(20,6+big*2);
    flashVignette(0.5);
    addFloat(m.x,m.y,`КОМБО ×${combo}`,0xffd75e,1.6+big*0.2);
    pluckNote(Math.min(combo,9),0.6);
  }
}

/* ============================================================================
   ITEM 3 — Flask fill animation (liquid rises + glow pulse) + quota "salute"
   ----------------------------------------------------------------------------
   NOTE 3: In `animate()`, inside the `moduleGroups.forEach((grp,key)=>{ ... })`
           loop, add this line right after the `if(!m) return;` guard:
             if(m.type==='flask') updateFlaskVisuals(m);
   ========================================================================== */
function updateFlaskVisuals(m){
  const grp=moduleGroups.get(`${m.x},${m.y}`); if(!grp) return;
  const liq=grp.getObjectByName('liq');
  const now=performance.now();
  if(liq){
    const fill=clamp(score/ORDERS[orderIdx].quota,0,1);
    liq.scale.y=0.45+fill*0.75;               // liquid level rises with score
    liq.position.y=0.28+fill*0.2;             // centre follows the rising level
    liq.material.emissiveIntensity=1.4+fill*1.8+Math.sin(now*0.005)*0.35*fill; // glow pulse
  }
  comboPop(m);                                 // ITEM 5: combo milestone pop
  // final "salute" burst when full order quota is reached
  if(!m.state.saluted && score>=ORDERS[orderIdx].quota){
    m.state.saluted=true;
    burstFx(m.x,m.y,0xffd75e); burstFx(m.x,m.y,0xb48cff); burstFx(m.x,m.y,0x7fd4ff);
    addWave(m.x,m.y,0xffd75e);
    shake=12; flashVignette(0.6);
    chime(); addFloat(m.x,m.y,'КВОТА ВЫПОЛНЕНА',0xffd75e,2.0);
  }
}
