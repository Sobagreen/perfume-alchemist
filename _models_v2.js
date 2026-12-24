/* =============================================================================
 * buildModule(type) — v2 rewrite of the 3D lab-module builder.
 *
 * WHAT CHANGED (vs. the original primitives):
 *   - Sources: real open-top wooden crate with metal corner braces, banding,
 *     a glass liner bowl, and glowing raw-material spheres (kept name 'raw').
 *   - Flask: round-bottom bulb + tapered glass neck, copper collar, tripod
 *     copper stand ring, and inlet tube (kept mesh 'liq' = MATS.liquid.gold).
 *   - Straight/elbow: glass tubes with copper end-collars and elbow joint.
 *   - Junction: copper T-body + a valve hand-wheel (kept mesh 'valve').
 *   - Condenser: glass outer jacket + inner core + copper cooling coil.
 *   - Fixative: radius-0.95 transparent 'aura' + glowing octahedron 'crystal'
 *     on a pedestal, plus a faint table ring marking the aura radius.
 *   - Splitter: copper hub with glass capillary arms.
 *   - Enfleurage: copper tray, wax layer, scattered glowing petals + 'glow'.
 *   - Burner: steel base, copper fuel tank, wick, emissive 'flame' cone + blue core.
 *   - Vat: glass body, copper lid/band/base; 'liq' is now a bottom-anchored
 *     cylinder so the fill-level scale.y animation reads as a rising level.
 *   - Resonator: glass dome, copper orbital rings, emissive octahedron core.
 *   - Catalyst: platinum honeycomb disc + copper rim + emissive gem.
 *   - Filter: charcoal canister with glass window, clamp bands, steel lid.
 *   - Siphon: glass Catmull-Rom tube + bulb + copper collars + gauge.
 *   - Prism: copper mount + quartz triangular prism + spectral glow.
 *   - Centrifuge: steel housing, rim, and a 4-arm 'rotor' group (kept) with
 *     glass test-tube buckets that sweep as the rotor spins.
 *
 * PRESERVED game-logic contracts (unchanged):
 *   - burner 'flame' mesh (animated scale flicker)
 *   - flask 'liq' (MATS.liquid.gold) and vat 'liq' (MATS.liquid.accord, scale.y)
 *   - centrifuge 'rotor' group (rotation.y animation)
 *   - fixative 'aura' (r≈0.95) + 'crystal'
 *   - junction 'valve' mesh
 *   - the trailing port-marker block, makeLabel(...), and grp.traverse() for
 *     userData.pickType='module' are left exactly as in the original.
 *
 * Uses only THREE (already imported) + existing helpers
 * (mesh/tube/PORTV/box/cyl/sphere/MATS/DEF/NOTE_HEX/makeLabel). No new imports.
 * ============================================================================= */
function buildModule(type){
  const grp=new THREE.Group();
  const M=MATS;
  const d=DEF[type];
  // --- local accent materials ---
  const IRON=new THREE.MeshStandardMaterial({color:0x3c424e,roughness:0.5,metalness:0.7});
  const COAL=new THREE.MeshStandardMaterial({color:0x15161a,roughness:0.95,metalness:0});
  const CRYSTAL=new THREE.MeshStandardMaterial({color:0xc9b2ff,roughness:0.15,metalness:0.3,emissive:0x6b4fb0,emissiveIntensity:0.7});

  switch(type){
    case 'src_top': case 'src_heart': case 'src_base': {
      const note=d.note;
      // wooden crate (open top)
      const crate=mesh(box(0.72,0.34,0.72),M.wood,'crate'); crate.position.y=0.17; grp.add(crate);
      // darker inner recess
      const inr=mesh(box(0.58,0.06,0.58),new THREE.MeshStandardMaterial({color:0x33230f,roughness:0.95,metalness:0}),'inr');
      inr.position.y=0.345; grp.add(inr);
      // metal corner braces
      for(const [sx,sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){
        const br=mesh(box(0.08,0.34,0.08),M.copperDark,'brace'); br.position.set(sx*0.36,0.17,sz*0.36); grp.add(br);
      }
      // metal banding
      const band=mesh(box(0.76,0.05,0.76),M.copperDark,'band'); band.position.y=0.08; grp.add(band);
      // glass liner bowl
      const liner=mesh(cyl(0.26,0.17,0.1,20),M.glass,'liner'); liner.position.y=0.36; grp.add(liner);
      // glowing raw material
      const mat=M.liquid[note];
      for(let i=0;i<6;i++){ const s=mesh(sphere(0.08+rand(0,0.025)),mat,'raw');
        s.position.set(rand(-0.13,0.13),0.40+rand(0,0.06),rand(-0.13,0.13)); grp.add(s); }
      // copper spout (toward port d=1 → +x)
      const spout=mesh(cyl(0.06,0.06,0.44,12),M.copper,'spout');
      spout.rotation.z=Math.PI/2; spout.position.set(0.5,0.3,0); grp.add(spout);
      const fl=mesh(cyl(0.1,0.1,0.04,12),M.copperDark,'flange');
      fl.rotation.z=Math.PI/2; fl.position.set(0.3,0.3,0); grp.add(fl);
      break;
    }
    case 'flask': {
      // round-bottom bulb + liquid
      const bulb=mesh(sphere(0.34),M.glass,'body'); bulb.position.y=0.36; grp.add(bulb);
      const liq=mesh(sphere(0.27),M.liquid.gold,'liq'); liq.position.y=0.31; grp.add(liq);
      // tapered glass neck
      const neck=mesh(cyl(0.07,0.1,0.34,14),M.glass,'neck'); neck.position.y=0.62; grp.add(neck);
      const collar=mesh(cyl(0.1,0.1,0.05,14),M.copper,'collar'); collar.position.y=0.78; grp.add(collar);
      // copper stand ring + 3 legs
      const ring=mesh(new THREE.TorusGeometry(0.3,0.03,10,28),M.copper,'ring');
      ring.rotation.x=Math.PI/2; ring.position.y=0.12; grp.add(ring);
      for(let i=0;i<3;i++){ const a=i*TAU/3;
        const leg=mesh(cyl(0.02,0.03,0.18,8),M.copperDark,'leg');
        leg.position.set(Math.cos(a)*0.3,0.07,Math.sin(a)*0.3); grp.add(leg); }
      // inlet tube from the west port
      grp.add(tube(new THREE.Vector3(-0.5,0.2,0),new THREE.Vector3(-0.06,0.6,0),0.05,M.copper,'in'));
      break;
    }
    case 'straight': {
      grp.add(tube(PORTV(3),PORTV(1),0.06,M.glass,'t'));
      grp.add(tube(PORTV(3),new THREE.Vector3(-0.1,0.13,0),0.08,M.copper,'collar'));
      grp.add(tube(PORTV(1),new THREE.Vector3(0.1,0.13,0),0.08,M.copper,'collar'));
      break;
    }
    case 'elbow': {
      const c=new THREE.Vector3(0,0.13,0);
      grp.add(tube(PORTV(1),c,0.06,M.glass,'t'));
      grp.add(tube(c,PORTV(0),0.06,M.glass,'t'));
      const joint=mesh(sphere(0.1),M.copper,'joint'); joint.position.copy(c); grp.add(joint);
      grp.add(tube(PORTV(1),new THREE.Vector3(0.15,0.13,0),0.08,M.copper,'collar'));
      grp.add(tube(PORTV(0),new THREE.Vector3(0,0.13,-0.15),0.08,M.copper,'collar'));
      break;
    }
    case 'junction': {
      const c=new THREE.Vector3(0,0.13,0);
      grp.add(tube(PORTV(3),c,0.06,M.copper,'t'));
      grp.add(tube(c,PORTV(0),0.06,M.copper,'t'));
      grp.add(tube(c,PORTV(1),0.06,M.copper,'t'));
      const body=mesh(sphere(0.13),M.copperDark,'body'); body.position.copy(c); grp.add(body);
      // valve stem + hand-wheel (kept name 'valve')
      const stem=mesh(cyl(0.03,0.03,0.26,10),M.steel,'stem'); stem.position.set(0,0.33,0); grp.add(stem);
      const wheel=mesh(new THREE.TorusGeometry(0.14,0.03,8,20),M.copper,'valve');
      wheel.rotation.x=Math.PI/2; wheel.position.set(0,0.46,0); grp.add(wheel);
      for(let i=0;i<3;i++){ const a=i*TAU/3;
        const spk=mesh(box(0.24,0.02,0.05),M.copper,'spoke');
        spk.rotation.y=a; spk.position.set(Math.cos(a)*0.11,0.46,Math.sin(a)*0.11); grp.add(spk); }
      break;
    }
    case 'condenser': {
      // glass outer jacket + inner core
      const jacket=mesh(cyl(0.2,0.2,0.72,18),M.glass,'jacket'); jacket.position.y=0.4; grp.add(jacket);
      const core=mesh(cyl(0.05,0.05,0.76,12),M.glass,'core'); core.position.y=0.4; grp.add(core);
      // copper cooling coil
      for(let i=0;i<9;i++){ const ring=mesh(new THREE.TorusGeometry(0.13,0.025,8,24),M.copper,'coil');
        ring.rotation.x=Math.PI/2; ring.position.y=0.12+i*0.075; grp.add(ring); }
      // copper caps
      const capT=mesh(cyl(0.14,0.2,0.08,18),M.copper,'cap'); capT.position.y=0.76; grp.add(capT);
      const capB=mesh(cyl(0.2,0.14,0.08,18),M.copper,'cap'); capB.position.y=0.05; grp.add(capB);
      grp.add(tube(PORTV(3),new THREE.Vector3(0,0.5,0),0.05,M.copper,'t'));
      grp.add(tube(new THREE.Vector3(0,0.5,0),PORTV(1),0.05,M.copper,'t'));
      break;
    }
    case 'fixative': {
      const aura=mesh(sphere(0.95),new THREE.MeshBasicMaterial({color:0xb48cff,transparent:true,opacity:0.05,depthWrite:false}),'aura');
      aura.position.y=0.3; grp.add(aura);
      // faint table ring marking the aura radius
      const ring=mesh(new THREE.TorusGeometry(0.95,0.012,8,48),new THREE.MeshBasicMaterial({color:0xb48cff,transparent:true,opacity:0.22,depthWrite:false}),'ring');
      ring.rotation.x=Math.PI/2; ring.position.y=0.02; grp.add(ring);
      // pedestal
      const base=mesh(cyl(0.2,0.26,0.12,20),M.steel,'base'); base.position.y=0.07; grp.add(base);
      const stem=mesh(cyl(0.04,0.04,0.2,10),M.copperDark,'stem'); stem.position.y=0.22; grp.add(stem);
      // main crystal (kept name 'crystal') + satellites
      const cr=mesh(new THREE.OctahedronGeometry(0.2),CRYSTAL,'crystal'); cr.position.y=0.44; grp.add(cr);
      for(let i=0;i<4;i++){ const a=i*TAU/4+0.6;
        const s=mesh(new THREE.OctahedronGeometry(0.08),CRYSTAL,'crys');
        s.position.set(Math.cos(a)*0.16,0.3,Math.sin(a)*0.16); grp.add(s); }
      break;
    }
    case 'splitter': {
      const c=new THREE.Vector3(0,0.13,0);
      grp.add(tube(PORTV(3),c,0.06,M.copper,'t'));
      grp.add(tube(c,PORTV(0),0.05,M.glass,'t'));
      grp.add(tube(c,PORTV(1),0.05,M.glass,'t'));
      const body=mesh(sphere(0.11),M.copperDark,'body'); body.position.copy(c); grp.add(body);
      break;
    }
    case 'enfleurage': {
      const rim=mesh(box(0.76,0.05,0.76),M.copperDark,'rim'); rim.position.y=0.06; grp.add(rim);
      const tray=mesh(box(0.7,0.06,0.7),M.copper,'tray'); tray.position.y=0.1; grp.add(tray);
      // absorbent wax/fat layer
      const wax=mesh(box(0.6,0.05,0.6),new THREE.MeshStandardMaterial({color:0xe8dcae,roughness:0.5,metalness:0.05}),'wax');
      wax.position.y=0.14; grp.add(wax);
      // scattered glowing petals
      for(let i=0;i<7;i++){ const p=mesh(sphere(0.05),new THREE.MeshStandardMaterial({color:0xffd75e,emissive:0xffd75e,emissiveIntensity:1.2}),'petal');
        p.position.set(rand(-0.24,0.24),0.18,rand(-0.24,0.24)); grp.add(p); }
      const glow=mesh(sphere(0.42),new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:0.09}),'glow');
      glow.position.y=0.3; grp.add(glow);
      break;
    }
    case 'burner': {
      const base=mesh(cyl(0.24,0.3,0.14,20),M.steel,'base'); base.position.y=0.08; grp.add(base);
      const tank=mesh(cyl(0.2,0.2,0.2,20),M.copper,'tank'); tank.position.y=0.22; grp.add(tank);
      const rim=mesh(cyl(0.16,0.2,0.04,20),M.copperDark,'rim'); rim.position.y=0.33; grp.add(rim);
      const wick=mesh(cyl(0.02,0.02,0.08,8),COAL,'wick'); wick.position.y=0.4; grp.add(wick);
      // flame (kept name 'flame') + inner blue core
      const flame=mesh(new THREE.ConeGeometry(0.14,0.46,16),new THREE.MeshStandardMaterial({color:0xffb347,emissive:0xff7b2c,emissiveIntensity:2.4}),'flame');
      flame.position.y=0.62; grp.add(flame);
      const core=mesh(new THREE.ConeGeometry(0.06,0.2,12),new THREE.MeshStandardMaterial({color:0xbfe8ff,emissive:0x8fd0ff,emissiveIntensity:2.6}),'flameCore');
      core.position.y=0.5; grp.add(core);
      break;
    }
    case 'vat': {
      const body=mesh(cyl(0.4,0.42,0.6,24),M.glass,'body'); body.position.y=0.35; grp.add(body);
      const base=mesh(cyl(0.42,0.44,0.06,24),M.copperDark,'base'); base.position.y=0.06; grp.add(base);
      // liquid — bottom-anchored cylinder so scale.y animation reads as fill level
      const liqGeo=new THREE.CylinderGeometry(0.34,0.34,0.26,20); liqGeo.translate(0,0.13,0);
      const liq=mesh(liqGeo,M.liquid.accord,'liq'); liq.position.y=0.1; grp.add(liq);
      const band=mesh(new THREE.TorusGeometry(0.41,0.025,8,24),M.copper,'band');
      band.rotation.x=Math.PI/2; band.position.y=0.4; grp.add(band);
      const lid=mesh(cyl(0.42,0.4,0.06,24),M.copper,'lid'); lid.position.y=0.66; grp.add(lid);
      const knob=mesh(sphere(0.05),M.copperDark,'knob'); knob.position.y=0.72; grp.add(knob);
      grp.add(tube(PORTV(3),new THREE.Vector3(-0.05,0.5,0),0.05,M.copper,'t'));
      grp.add(tube(new THREE.Vector3(0.05,0.5,0),PORTV(1),0.05,M.copper,'t'));
      break;
    }
    case 'resonator': {
      const dome=mesh(sphere(0.34,24),M.glass,'dome'); dome.scale.y=0.7; dome.position.y=0.3; grp.add(dome);
      const base=mesh(cyl(0.32,0.36,0.08,24),M.steel,'base'); base.position.y=0.05; grp.add(base);
      const core=mesh(new THREE.OctahedronGeometry(0.12),new THREE.MeshStandardMaterial({color:0xd9c6ff,emissive:0x9b6bff,emissiveIntensity:1.0,roughness:0.2,metalness:0.4}),'core');
      core.position.y=0.28; grp.add(core);
      const r1=mesh(new THREE.TorusGeometry(0.24,0.02,8,28),M.copper,'ring'); r1.rotation.x=Math.PI/2; r1.position.y=0.3; grp.add(r1);
      const r2=mesh(new THREE.TorusGeometry(0.32,0.018,8,28),M.copper,'ring'); r2.rotation.z=Math.PI/2.2; r2.position.y=0.32; grp.add(r2);
      break;
    }
    case 'catalyst': {
      const disc=mesh(cyl(0.3,0.3,0.08,32),M.steel,'disc'); disc.position.y=0.18; grp.add(disc);
      const rim=mesh(cyl(0.31,0.31,0.04,32),M.copper,'rim'); rim.position.y=0.22; grp.add(rim);
      // platinum honeycomb top
      const honey=mesh(cyl(0.26,0.26,0.03,32),new THREE.MeshStandardMaterial({color:0xcfd6e4,roughness:0.25,metalness:1.0}),'honey');
      honey.position.y=0.25; grp.add(honey);
      const gem=mesh(sphere(0.1),new THREE.MeshStandardMaterial({color:0xfff2cf,emissive:0xc8863a,emissiveIntensity:1.2,metalness:0.9,roughness:0.1}),'gem');
      gem.position.y=0.31; grp.add(gem);
      break;
    }
    case 'filter': {
      const body=mesh(cyl(0.28,0.28,0.5,24),IRON,'body'); body.position.y=0.3; grp.add(body);
      // glass viewing window + charcoal fill
      const win=mesh(box(0.42,0.3,0.06),M.glass,'window'); win.position.y=0.3; grp.add(win);
      const coal=mesh(box(0.36,0.24,0.05),COAL,'coal'); coal.position.y=0.3; grp.add(coal);
      const lid=mesh(cyl(0.3,0.28,0.06,24),M.steel,'lid'); lid.position.y=0.56; grp.add(lid);
      const base=mesh(cyl(0.28,0.3,0.06,24),M.steel,'base'); base.position.y=0.04; grp.add(base);
      for(let i=0;i<2;i++){ const b=mesh(new THREE.TorusGeometry(0.29,0.02,8,24),M.copper,'band');
        b.rotation.x=Math.PI/2; b.position.y=0.18+i*0.22; grp.add(b); }
      break;
    }
    case 'siphon': {
      const pts=[new THREE.Vector3(-0.4,0.15,0),new THREE.Vector3(0.05,0.62,0),new THREE.Vector3(0.4,0.22,0)];
      const curve=new THREE.CatmullRomCurve3(pts);
      grp.add(mesh(new THREE.TubeGeometry(curve,20,0.045,10,false),M.glass,'siphon'));
      grp.add(tube(PORTV(3),new THREE.Vector3(-0.36,0.16,0),0.06,M.copper,'collar'));
      grp.add(tube(PORTV(1),new THREE.Vector3(0.36,0.23,0),0.06,M.copper,'collar'));
      const bulb=mesh(sphere(0.14),M.glass,'bulb'); bulb.position.set(0.05,0.62,0); grp.add(bulb);
      const gauge=mesh(cyl(0.07,0.07,0.02,16),M.copperDark,'gauge'); gauge.position.set(0.11,0.68,0); grp.add(gauge);
      break;
    }
    case 'prism': {
      const base=mesh(cyl(0.18,0.24,0.08,20),M.copperDark,'base'); base.position.y=0.05; grp.add(base);
      const prism=mesh(new THREE.ConeGeometry(0.3,0.5,3,1),new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.02,metalness:0,transmission:1,thickness:0.3,ior:1.6,emissive:0x9b6bff,emissiveIntensity:0.5}),'prism');
      prism.rotation.y=Math.PI/6; prism.position.y=0.3; grp.add(prism);
      const glow=mesh(sphere(0.3),new THREE.MeshBasicMaterial({color:0x9b6bff,transparent:true,opacity:0.08,depthWrite:false}),'glow');
      glow.position.y=0.3; grp.add(glow);
      break;
    }
    case 'centrifuge': {
      const body=mesh(cyl(0.3,0.36,0.42,24),M.steel,'body'); body.position.y=0.24; grp.add(body);
      const rim=mesh(new THREE.TorusGeometry(0.3,0.03,8,24),M.copper,'rim'); rim.rotation.x=Math.PI/2; rim.position.y=0.45; grp.add(rim);
      const lid=mesh(cyl(0.3,0.3,0.04,24),M.copperDark,'lid'); lid.position.y=0.47; grp.add(lid);
      // spinning rotor (kept name 'rotor')
      const rotor=new THREE.Group(); rotor.name='rotor'; rotor.position.y=0.42;
      const hub=mesh(cyl(0.1,0.12,0.06,16),M.copper,'hub'); rotor.add(hub);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        const arm=mesh(box(0.4,0.03,0.07),M.copper,'arm');
        arm.position.x=Math.cos(a)*0.2; arm.position.z=Math.sin(a)*0.2; arm.rotation.y=a; rotor.add(arm);
        const bucket=mesh(cyl(0.05,0.06,0.2,10),M.glass,'bucket');
        bucket.position.x=Math.cos(a)*0.36; bucket.position.z=Math.sin(a)*0.36;
        bucket.rotation.z=Math.PI/2; bucket.rotation.y=-a; rotor.add(bucket);
      }
      grp.add(rotor);
      break;
    }
  }
  // маркеры портов (цветные точки: выход/вход/двусторонний)
  DEF[type].ports.forEach(p=>{
    const roleMat=p.role==='out'?M.portOut:(p.role==='in'?M.portIn:M.portIO);
    const dot=mesh(sphere(0.05,10,10),roleMat,'port');
    dot.position.copy(PORTV(p.d)); grp.add(dot);
  });
  // подпись
  const sp=makeLabel(d.short||d.name, d.color||0xe8c168);
  sp.position.y=1.08; grp.add(sp);
  grp.traverse(o=>{ if(o.isMesh) o.userData.pickType='module'; });
  return grp;
}
