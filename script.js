const transport = Tone.getTransport();

// Read actual instrument output. Meter receives a parallel signal,
// so sound still goes to the speakers normally.
const visualMeter = new Tone.Meter({ normalRange: true, smoothing: 0.65 });
const groups = [...document.querySelectorAll(".orb-group")];
const energy = [0, 0, 0];
function animateOrbs() {
  // Follow the summed signal so cancellation is visible in both voices.
  const sum = visualMeter.getValue();
  const levels = meters.map(m => m.getValue());
  const overlap = Math.min(1, 20 * Math.min(levels[0], levels[1]));
  levels.forEach((level, i) => {
    const mix = i === 2 ? level : level + overlap * sum;
    energy[i] += .09 * (Math.min(1, mix * 5) - energy[i]);
  });
  groups.forEach(orb => {
    const i = orb.classList.contains("orb-group--purple") ? 0 :
      orb.classList.contains("orb-group--green") ? 1 : 2;
    orb.style.setProperty("--audio-scale", (1 + .04 * energy[i]).toFixed(4));
  });
  requestAnimationFrame(animateOrbs);
}
requestAnimationFrame(animateOrbs);
transport.bpm.value = 118;

const synthSettings = {
  volume: -7,
  envelope: {
    attack: 0.2,
    decay: 0.35,
    sustain: 0.7,
    release: 0.8,
  },
  oscillator: {
    type: "sine",
  },
};

const bassSettings = {
  volume: -12,
  envelope: {
    attack: 0.05,
    decay: 0.2,
    sustain: 0.35,
    release: 0.8,
  },
  oscillator: {
    type: "sawtooth",
  },
};

const master = new Tone.Limiter(-2).toDestination();
const meters = [0,1,2].map(()=>new Tone.Meter({normalRange:true,smoothing:.65}));
const pans = [-.1,.1,0].map(v=>new Tone.Panner(v).connect(master));
pans.forEach((p,i)=>{p.connect(meters[i]);if(i<2)p.connect(visualMeter)});
const delays = [0,1].map(()=>new Tone.FeedbackDelay("8n",.25));
const reverbs = [0,1].map(()=>new Tone.Reverb({decay:3,wet:.18}));
const filters = [new Tone.Filter(4200,"lowpass"),new Tone.Filter(2100,"lowpass"),new Tone.Filter(1600,"lowpass")];
const driveFx = new Tone.Distortion({distortion:.35,wet:.2});
const synth1 = new Tone.PolySynth(Tone.Synth);
const synth2 = new Tone.PolySynth(Tone.Synth);
const bassSynth = new Tone.PolySynth(Tone.Synth);
[synth1,synth2].forEach((v,i)=>{delays[i].wet.value=.12;v.chain(filters[i],delays[i],reverbs[i],pans[i])});
bassSynth.chain(filters[2],driveFx,pans[2]);

synth1.set(synthSettings);
synth2.set({ ...synthSettings, detune: 12 });
bassSynth.set({ ...bassSettings, oscillator: { type: "triangle" }, volume: -18, envelope: { attack: 0.015, decay: 0.25, sustain: 0.55, release: 0.55 } });

// Two bars, with time for the near-unison voices to drift apart.
const synth1Sequence = ["A3", "E4", "C4", "G4"].map((noteName, i) => ({
  time: Math.floor(i / 2) + ":" + (i % 2 * 2) + ":0",
  noteName, duration: "2n", velocity: .42
}));
const synth2Sequence = synth1Sequence.map(note => ({ ...note }));

const bassSequence = [
  { time: "0:0:0", noteName: "A1", duration: "8n", velocity: 0.82 },
  { time: "0:1:2", noteName: "A1", duration: "16n", velocity: 0.62 },
  { time: "0:2:0", noteName: "E2", duration: "8n", velocity: 0.76 },
  { time: "0:3:2", noteName: "G1", duration: "16n", velocity: 0.66 },
  { time: "1:0:0", noteName: "F1", duration: "8n", velocity: 0.82 },
  { time: "1:1:2", noteName: "F1", duration: "16n", velocity: 0.62 },
  { time: "1:2:0", noteName: "C2", duration: "8n", velocity: 0.76 },
  { time: "1:3:0", noteName: "E2", duration: "16n", velocity: 0.68 },
  { time: "1:3:2", noteName: "G1", duration: "16n", velocity: 0.58 },
];

const drumsSequence = [
  { time: "0:0:0", noteName: "C2", duration: "8n", velocity: 0.9 },
  { time: "0:1:0", noteName: "D2", duration: "8n", velocity: 0.72 },
  { time: "0:1:2", noteName: "C2", duration: "16n", velocity: 0.48 },
  { time: "0:2:0", noteName: "C2", duration: "8n", velocity: 0.82 },
  { time: "0:3:0", noteName: "D2", duration: "8n", velocity: 0.76 },
  { time: "0:3:3", noteName: "C2", duration: "16n", velocity: 0.5 },
  { time: "1:0:0", noteName: "C2", duration: "8n", velocity: 0.9 },
  { time: "1:1:0", noteName: "D2", duration: "8n", velocity: 0.72 },
  { time: "1:2:0", noteName: "C2", duration: "8n", velocity: 0.82 },
  { time: "1:2:2", noteName: "C2", duration: "16n", velocity: 0.48 },
  { time: "1:3:0", noteName: "D2", duration: "8n", velocity: 0.78 },
];

const drumsSampler = new Tone.Sampler({
  urls: {
    C2: "BT7A0D0.WAV",
    D2: "ST0T3S7.WAV",
  },
  baseUrl:
    "https://raw.githubusercontent.com/ZakharDay/ADC-GID-26-27/main/tutorial_5/roland_tr_909/",
}).toDestination();

let fieldRoot = 220;
const synth1Part = new Tone.Part((time, note) => {
  Tone.getDraw().schedule(() => {
    fieldRoot = Tone.Frequency(note.noteName).toFrequency();
  }, time);
  synth1.triggerAttackRelease(
    note.noteName,
    note.duration,
    time,
    note.velocity,
  );
}, synth1Sequence).start(0);

const synth2Part = new Tone.Part((time, note) => {
  synth2.triggerAttackRelease(
    note.noteName,
    note.duration,
    time,
    note.velocity,
  );
}, synth2Sequence).start(0);

const bassPart = new Tone.Part((time, note) => {
  bassSynth.triggerAttackRelease(
    Tone.Frequency(note.noteName).transpose(12).toNote(),
    note.duration,
    time,
    note.velocity * 0.7,
  );
}, bassSequence).start(0);

const drumsPart = new Tone.Part((time, note) => {
  drumsSampler.triggerAttackRelease(
    note.noteName,
    note.duration,
    time,
    note.noteName === "D2" ? note.velocity * 0.62 : note.velocity * 0.82,
  );
}, drumsSequence).start(0);

synth1Part.loopEnd = "2m";
synth2Part.loopEnd = "2m";
bassPart.loopEnd = "2m";
drumsPart.loopEnd = "2m";

synth1Part.loop = true;
synth2Part.loop = true;
bassPart.loop = true;
drumsPart.loop = true;

synth1Part.mute = true;
synth2Part.mute = true;
bassPart.mute = true;
drumsPart.mute = true;

let audioStarted = false;

async function startAudio() {
  if (audioStarted) return;
  await Tone.start();
  // Background drum beat disabled in the orbit preview.
  drumsPart.mute = true;
  transport.start();
  audioStarted = true;
}

function initSynthPanel(panel, synth) {
  panel.querySelectorAll("[data-envelope]").forEach((slider) => {
    slider.addEventListener("input", (event) => {
      const name = event.target.dataset.envelope;

      synth.set({
        envelope: {
          [name]: Number(event.target.value),
        },
      });
    });
  });

  const buttons = panel.querySelectorAll("[data-wave]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      let type = button.dataset.wave;

      if (type === "pulse") {
        type = "square";
      }

      synth.set({
        oscillator: {
          type: type,
        },
      });

      buttons.forEach((item) => {
        item.classList.remove("active");
      });

      button.classList.add("active");
    });
  });
}

function initPowerButtons() {
  document.querySelectorAll("[data-power]").forEach((button) => {
    button.classList.remove("active");

    button.addEventListener("click", async () => {
      await startAudio();

      const power = button.dataset.power;

      if (power === "synth1") {
        synth1Part.mute = !synth1Part.mute;
        button.classList.toggle("active", !synth1Part.mute);
      }

      if (power === "synth2") {
        synth2Part.mute = !synth2Part.mute;
        button.classList.toggle("active", !synth2Part.mute);
      }

      if (power === "bass") {
        bassPart.mute = !bassPart.mute;
        button.classList.toggle("active", !bassPart.mute);
      }
    });
  });
}

function updateKnob(input) {
  const min = Number(input.min);
  const max = Number(input.max);
  const value = Number(input.value);
  const percent = (value - min) / (max - min);

  input.closest(".dial").style.setProperty("--value", percent);
}

function initBassControls() {
  const drive = document.getElementById("drive");
  const cutoff = document.getElementById("cutoff");
  const resonance = document.getElementById("resonance");
  const sub = document.getElementById("sub");

  [drive, cutoff, resonance].forEach((input) => {
    updateKnob(input);
    input.addEventListener("input", () => {
      updateKnob(input);
    });
  });

  drive.addEventListener("input", (event) => {
    const value = Number(event.target.value);
    driveFx.distortion = value; driveFx.wet.rampTo(value,.1);
  });

  cutoff.addEventListener("input", (event) => {
    const value = Number(event.target.value);
    filters[2].frequency.rampTo(value,.1);
  });

  resonance.addEventListener("input", (event) => {
    const value = Number(event.target.value);
    filters[2].Q.rampTo(value,.1);
  });

  sub.addEventListener("input", (event) => {
    bassSynth.volume.value = Number(event.target.value);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSynthPanel(document.querySelector('[data-synth="1"]'), synth1);
  initSynthPanel(document.querySelector('[data-synth="2"]'), synth2);
  initPowerButtons();
  initBassControls();
});


// ORBIT edits the existing two synth parts and bass part, not separate voices.
const orbitSvg=document.getElementById('orbit-svg');
const orbitParts=[synth1Part,synth2Part,bassPart];
const orbitSequences=[synth1Sequence,synth2Sequence,bassSequence];
const orbitSteps=16,orbitRadii=[200,145,92],orbitCenter=230;
const svgNS='http://www.w3.org/2000/svg';
const orbitState=orbitSequences.map(seq=>Array.from({length:orbitSteps},(_,step)=>
 seq.some(note=>orbitStepOf(note.time)===step)));
let orbitPhase=0,orbitVisualStep=0;
function orbitStepOf(time){
 const [bar,beat,sixteenth]=time.split(':').map(Number);
 return (bar*8+beat*2+Math.floor(sixteenth/2))%orbitSteps;
}
function orbitPoint(radius,step){
 const angle=-Math.PI/2+step*Math.PI*2/orbitSteps;
 return [orbitCenter+radius*Math.cos(angle),orbitCenter+radius*Math.sin(angle)];
}
function orbitElement(tag,attrs){
 const el=document.createElementNS(svgNS,tag);
 Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,value));
 orbitSvg.appendChild(el);return el;
}
const orbitDots=[];
const pitchOffsets=orbitState.map(a=>a.map(()=>0)), noteStrength=orbitState.map(a=>a.map(()=>1));
const originalBackground=document.querySelector(".background");
const layoutOrbs=[...originalBackground.querySelectorAll(".orb-group")];for(let i=0;i<18;i++){const orb=layoutOrbs[i%9].cloneNode(true);groups.push(orb);originalBackground.append(orb);const y=30+(i/18)*65;orb.style.top=y+"%";orb.style.bottom="auto";orb.style.left=([ -12,28,68,4,50,82][i%6])+"vw";orb.style.right="auto";orb.style.width=([32,19,43,12,28,15][i%6])+"vw";orb.style.animationDelay=-(i*4+9)+"s"}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
orbitRadii.forEach((radius,ring)=>{
 orbitElement('circle',{cx:230,cy:230,r:radius,class:'orbit-ring'});
 const dots=[];
 for(let step=0;step<orbitSteps;step++){
  const [cx,cy]=orbitPoint(radius,step);
  const dot=orbitElement('circle',{cx,cy,r:ring===0?9:7,class:'orbit-step'+(orbitState[ring][step]?' is-on':'')});
  const hit=orbitElement('circle',{cx,cy,r:18,class:'orbit-hit'});
  let gesture=null;
  function paint(){const [x,y]=orbitPoint(radius+pitchOffsets[ring][step]*2,step);for(const el of [dot,hit]){el.setAttribute("cx",x);el.setAttribute("cy",y)}dot.setAttribute("r",(ring===0?9:7));dot.classList.toggle("is-on",orbitState[ring][step]);}
  function report(){document.getElementById("orbit-note").textContent=["Synth 1","Synth 2","Bass"][ring]+" · step "+(step+1)+" · pitch "+(pitchOffsets[ring][step]>=0?"+":"")+pitchOffsets[ring][step]+" st · strength "+Math.round(noteStrength[ring][step]*100)+"%";}
  function radial(e){const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(orbitSvg.getScreenCTM().inverse());return Math.hypot(p.x-230,p.y-230)}
  hit.addEventListener("pointerdown",e=>{e.preventDefault();hit.setPointerCapture(e.pointerId);gesture={r:radial(e),pitch:pitchOffsets[ring][step],x:e.clientX,y:e.clientY,moved:false};document.querySelectorAll(".orbit-step.is-selected").forEach(d=>d.classList.remove("is-selected"));dot.classList.add("is-selected");report()});
  hit.addEventListener("pointermove",e=>{if(!gesture)return;if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>4)gesture.moved=true;if(gesture.moved){pitchOffsets[ring][step]=clamp(gesture.pitch+Math.round((radial(e)-gesture.r)/2),-12,12);orbitState[ring][step]=true;paint();report()}});
  hit.addEventListener("pointerup",()=>{if(!gesture)return;if(!gesture.moved)orbitState[ring][step]=!orbitState[ring][step];gesture=null;paint();report();rebuildOrbitPart(ring)});
  hit.addEventListener("pointercancel",()=>{gesture=null;rebuildOrbitPart(ring)});
  hit.setAttribute("tabindex","0");hit.setAttribute("role","button");hit.setAttribute("aria-label",["Synth 1","Synth 2","Bass"][ring]+" step "+(step+1));
  hit.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();orbitState[ring][step]=!orbitState[ring][step];paint();report();rebuildOrbitPart(ring)}});
  dot.resetPosition=paint;
  dots.push(dot);
 }
 orbitDots.push(dots);
});
const orbitHand=orbitElement('line',{x1:230,y1:230,x2:230,y2:30,class:'orbit-hand'});
orbitElement('circle',{cx:230,cy:230,r:7,class:'orbit-center'});
function rebuildOrbitPart(ring){
 const part=orbitParts[ring];part.clear();
 for(let step=0;step<orbitSteps;step++){
 if(!orbitState[ring][step])continue;
 const matches=orbitSequences[ring].filter(n=>orbitStepOf(n.time)===step);
 const notes=matches.length?matches:[{time:"0:0:0",noteName:ring<2?["A3","C4","E4","G4"][step%4]:["A1","E2","F1","C2"][step%4],duration:"8n",velocity:ring===2?.55:.25}];
 const shifted=(step+(ring===1?orbitPhase:0))%orbitSteps;
 notes.forEach(n=>{const sub=shifted%2*2+(matches.length?Number(n.time.split(":")[2])%2:0);const shift=pitch=>Tone.Frequency(pitch).transpose(pitchOffsets[ring][step]).toNote();part.add(Math.floor(shifted/8)+":"+Math.floor(shifted%8/2)+":"+sub,{...n,noteName:Array.isArray(n.noteName)?n.noteName.map(shift):shift(n.noteName),velocity:clamp(n.velocity*noteStrength[ring][step],.01,1)})});
 }
}
document.getElementById('orbit-tempo').addEventListener('input',event=>{
 transport.bpm.rampTo(Number(event.target.value),0.12);
});
document.getElementById('orbit-phase').addEventListener('input',event=>{
 orbitPhase=Math.round(Number(event.target.value)/100*15);
 rebuildOrbitPart(1);
});
function drawOrbit(){
 traceOrbit();
 const progress=transport.state==='started'?(transport.ticks%(transport.PPQ*8))/(transport.PPQ*8):0;
 const [x,y]=orbitPoint(200,progress*orbitSteps);
 orbitHand.setAttribute('x2',x);orbitHand.setAttribute('y2',y);
 requestAnimationFrame(drawOrbit);
}
requestAnimationFrame(drawOrbit);

const $=id=>document.getElementById(id);
let frozen=false;
function status(t){$("live-status").textContent=t}
function refreshOrbit(){orbitState.forEach((steps,i)=>{steps.forEach((on,j)=>orbitDots[i][j].classList.toggle("is-on",on));rebuildOrbitPart(i)})}
function randomize(){orbitState.forEach((steps,i)=>steps.forEach((_,j)=>steps[j]=Math.random()<(i===0?.65:i===1?.4:.5)));refreshOrbit();status("New orbit pattern")}
function sync(){orbitPhase=0;$("orbit-phase").value=0;rebuildOrbitPart(1);status("Sequences aligned")}
async function play(){if(!audioStarted){await startAudio();document.querySelectorAll("[data-power]").forEach((b,i)=>{orbitParts[["synth1","synth2","bass"].indexOf(b.dataset.power)].mute=false;b.classList.add("active")})}else if(transport.state==="started"){transport.pause();fieldVoices.forEach(v=>v.triggerRelease());[synth1,synth2,bassSynth].forEach(v=>v.releaseAll())}else transport.start();$("play").classList.toggle("active",transport.state==="started")}
function detune(){synth2.set({detune:Number($("detune").value)});status("Detune "+$("detune").value+" cents")}
function phase(){synth2.set({oscillator:{phase:Number($("wavephase").value)}});status("Oscillator phase "+$("wavephase").value+"°")}
function morph(){const x=Number($("morph").value)/100;const e=x*x*(3-2*x);filters[0].frequency.rampTo(4200-3300*e,.3);filters[1].frequency.rampTo(2100+4000*e,.3);reverbs.forEach(r=>r.wet.rampTo(.18+.55*e,.4));delays.forEach(d=>d.wet.rampTo(.12+.35*e,.4));pans[0].pan.rampTo(-.35-.5*e,.3);pans[1].pan.rampTo(.35+.5*e,.3)}
async function freeze(){await startAudio();frozen=!frozen;$("freeze").classList.toggle("active",frozen);if(frozen){synth1.triggerAttack("A4");synth2.triggerAttack("A4");reverbs.forEach(r=>r.wet.rampTo(.8,.3));}else{[synth1,synth2].forEach(v=>v.triggerRelease("A4"));morph()}status(frozen?"Sustained shared tone":"Released")}
$("play").onclick=play;$("random").onclick=randomize;$("sync").onclick=sync;$("freeze").onclick=freeze;$("detune").oninput=detune;$("wavephase").oninput=phase;$("morph").oninput=morph;
$("beat").onclick=async()=>{await startAudio();drumsPart.mute=!drumsPart.mute;$("beat").classList.toggle("active",!drumsPart.mute)};
document.addEventListener("keydown",e=>{if(e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.code;const map={KeyQ:"synth1",KeyW:"synth2",KeyE:"bass"};if(map[k])document.querySelector('[data-power="'+map[k]+'"]').click();else if(k==="Space"){e.preventDefault();play()}else if(k==="KeyR")randomize();else if(k==="KeyS")sync();else if(k==="KeyF")freeze();else if(k==="KeyB")$("beat").click();else if(k==="KeyZ"||k==="KeyX"){$("detune").value=Number($("detune").value)+(k==="KeyZ"?-1:1);$("detune").dispatchEvent(new Event("input"))}else if(k==="KeyA"||k==="KeyD"){$("orbit-phase").value=Number($("orbit-phase").value)+(k==="KeyA"?-7:7);$("orbit-phase").dispatchEvent(new Event("input"))}});

document.querySelectorAll(".envelope label").forEach(l=>l.dataset.caption=l.querySelector("input").dataset.envelope);
["detune","wavephase","morph"].forEach((id,i)=>{const el=$(id);const update=()=>{updateKnob(el);$(id+"-value").textContent=el.value+[" cents","°","%"][i]};el.addEventListener("input",update);update()});
[0,1].forEach(i=>{[["delay",delays[i].wet],["reverb",reverbs[i].wet],["pan",pans[i].pan]].forEach(([name,param])=>{$(name+i).addEventListener("input",e=>param.rampTo(Number(e.target.value)/100,.15))})});
const originalPattern=orbitState.map(a=>a.slice());
let pendingPattern=null;
function applyPattern(n){orbitState.forEach((a,i)=>a.forEach((_,j)=>a[j]=n===0?originalPattern[i][j]:n===1?j%(i+3)===0:(j+i)%3!==0));refreshOrbit();document.querySelectorAll("[data-pattern]").forEach(b=>b.classList.toggle("active",Number(b.dataset.pattern)===n));status("Pattern "+["A","B","C"][n])}
document.querySelectorAll("[data-pattern]").forEach(b=>b.onclick=()=>{const n=Number(b.dataset.pattern);if(transport.state!=="started"){applyPattern(n);return}if(pendingPattern!==null)transport.clear(pendingPattern);pendingPattern=transport.scheduleOnce(()=>{applyPattern(n);pendingPattern=null},"@1m");status("Pattern queued")});
const canvas=$("wavefield"),ctx=canvas.getContext("2d");
const fieldVoices = [-22, -22, -27].map((volume, i) =>
  new Tone.Synth({
    oscillator: { type: "sine" }, volume,
    envelope: { attack: .06, decay: .25, sustain: .78, release: .45 }
  }).connect(pans[i])
);
const impulses = [[], [], []], last = [-Infinity, -Infinity, -Infinity];
let previous = null;
function touchWaves(e) {
  const r = canvas.getBoundingClientRect();
  const x = clamp((e.clientX - r.left) / r.width, 0, 1);
  const y = (e.clientY - r.top) / r.height;
  const now = performance.now();
  for (let i = 0; i < 3; i++) {
    const base = .25 * (i + 1);
    const crossed = previous !== null && (previous - base) * (y - base) < 0;
    if ((!crossed && Math.abs(y - base) > .065) || now - last[i] < 220) continue;
    last[i] = now;
    impulses[i].push({x, t: now});
    const cents = Number($("detune").value) * (.5 + x);
    const ratio = [1, 2 ** (cents / 1200), 2][i];
    fieldVoices[i].triggerAttackRelease(fieldRoot * ratio, "2n", undefined, .45 + .5*x);
  }
  previous = y;
}
canvas.addEventListener("pointerdown", async e => {
  previous = null;
  await Tone.start();
  touchWaves(e);
});
canvas.addEventListener("pointermove", e => {
  if (Tone.getContext().state === "running") touchWaves(e);
});
for (const event of ["pointerleave", "pointercancel"]) {
  canvas.addEventListener(event, () => previous = null);
}
function renderField(t){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=r.width,h=r.height;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);for(let i=0;i<3;i++){impulses[i]=impulses[i].filter(p=>t-p.t<2200);for(let layer=0;layer<5;layer++){ctx.beginPath();ctx.strokeStyle=["#bc82e0","#91c77d","#68bedb"][i];ctx.globalAlpha=.22+layer*.17;ctx.lineWidth=layer===4?2:1.2;for(let x=0;x<=w;x+=2){const u=x/w;let wave=Math.sin(u*19+t*.0015+i)*.018;for(const p of impulses[i]){const age=(t-p.t)/1000,dist=Math.abs(u-p.x);wave+=Math.sin(dist*65-age*22)*Math.exp(-Math.pow((dist-age*.32)*7,2)-age*1.9)*.075}const y=h*(.25+i*.25+ .105*Math.tanh(wave/.105))+(layer-2)*4;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}}ctx.globalAlpha=1;requestAnimationFrame(renderField)}requestAnimationFrame(renderField);
$("orbit-play").onclick=play;
$("orbit-random").onclick=randomize;
$("orbit-clear").onclick=()=>{orbitState.forEach(a=>a.fill(false));refreshOrbit();$("orbit-note").textContent="All notes cleared"};
$("orbit-reset").onclick=()=>{pitchOffsets.forEach(a=>a.fill(0));noteStrength.forEach(a=>a.fill(1));applyPattern(0);orbitDots.flat().forEach(d=>d.resetPosition());$("orbit-note").textContent="Original notes restored"};

[0,1].forEach(i=>{const el=$("level"+i);if(el)el.addEventListener("input",()=>[synth1,synth2][i].volume.rampTo(Number(el.value),.15))});

// Numeric readouts reflect the current controls, including keyboard changes.
(()=>{
 const controls=[...document.querySelectorAll('.custom-layout .orbit-bank input[type="range"], .custom-layout .interference-bank input[type="range"]')];
 const entries=controls.map(el=>{
 const id=el.id, env=el.dataset.envelope;
 const names={drive:'Drive',cutoff:'Cutoff',resonance:'Resonance',sub:'Sub','orbit-tempo':'Tempo','orbit-phase':'Sequence phase',detune:'Detune',wavephase:'Wave phase',morph:'Morph'};
 const name=env||names[id]||id.replace(/\\d+$/,'');
 el.setAttribute('aria-label',name);el.title=name;
 let out=document.getElementById(id+'-value');
 if(!out){out=document.createElement('output');out.className='value-readout';const parent=el.closest('.knob-control')||el.parentElement;parent.append(out);}
 return {el,out,id,env};
 });
 function refresh(){for(const {el,out,id,env} of entries){const n=Number(el.value);let v=String(n);
 if(env==='sustain'||id==='drive')v=Math.round(n*100)+'%';else if(env)v=n.toFixed(2)+' s';else if(id==='orbit-tempo')v=n+' BPM';else if(id==='cutoff')v=n+' Hz';else if(id==='sub'||id.startsWith('level'))v=n+' dB';else if(id==='detune')v=n+' cents';else if(id==='wavephase')v=n+'°';else if(id.startsWith('pan'))v=n===0?'C':Math.abs(n)+'% '+(n<0?'L':'R');else if(id==='morph'||id==='orbit-phase'||/^(delay|reverb)/.test(id))v=n+'%';
 if(out.textContent!==v)out.textContent=v;
 }}
 document.addEventListener('input',refresh);refresh();setInterval(refresh,150);
})();

// Draw a fading arc at each sounding step, including the second ring's offset.
let lastPulse = -1;
function traceOrbit() {
  if (transport.state !== "started") {
    lastPulse = -1;
    return;
  }
  const pulse = Math.floor(transport.ticks / (transport.PPQ / 2));
  if (pulse === lastPulse) return;
  lastPulse = pulse;
  orbitParts.forEach((part, ring) => {
    const step = (pulse + orbitSteps - (ring === 1 ? orbitPhase : 0)) % orbitSteps;
    if (part.mute || !orbitState[ring][step]) return;
    const radius = orbitRadii[ring] + pitchOffsets[ring][step] * 2;
    const start = orbitPoint(radius, step);
    const end = orbitPoint(radius, step + .88);
    const color = ["#e49aff", "#b0ff92", "#8aeaff"][ring];
    const path = orbitElement("path", {
      d: `M${start} A${radius} ${radius} 0 0 1 ${end}`,
      stroke: color, "stroke-width": 7, "stroke-linecap": "round",
      fill: "none", "pointer-events": "none", pathLength: 1, class: "note-trail"
    });
    path.style.filter = "drop-shadow(0 0 6px " + color + ")";
    path.style.strokeDasharray = "1";
    const duration = 30000 / transport.bpm.value;
    path.animate([
      {strokeDashoffset: "1", opacity: 1},
      {strokeDashoffset: "0", opacity: .85, offset: .4},
      {strokeDashoffset: "0", opacity: 0}
    ], duration * 2.5).onfinish = () => path.remove();
  });
}

const stage = $("sound-stage");
const enter = $("immerse");
const leave = $("return-controls");
const instrument = document.querySelector("main");
let hideTimer;
function showExit() {
  stage.classList.remove("quiet");
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => stage.classList.add("quiet"), 3200);
}
function immerse(on) {
  document.body.classList.toggle("immersed", on);
  instrument.inert = on;
  stage.inert = !on;
  if (on) {
    showExit();
    leave.focus({preventScroll:true});
  } else {
    enter.focus({preventScroll:true});
  }
}
enter.onclick = () => immerse(true);
leave.onclick = () => immerse(false);
stage.onpointermove = showExit;
stage.onpointerdown = showExit;
document.addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "KeyI") immerse(stage.inert);
  if (e.key === "Escape" && !stage.inert) immerse(false);
  if (e.key === "Tab" && !stage.inert) showExit();
});

["Synth 1", "Synth 2", "Bass"].forEach((name, i) => {
  const orb = layoutOrbs[i * 3].cloneNode(true);
  groups.push(orb);
  stage.append(orb);
  orb.classList.add("spatial");
  orb.setAttribute("role", "slider");
  orb.tabIndex = 0;
  orb.setAttribute("aria-label", name + " pan");
  orb.setAttribute("aria-valuemin", "-100");
  orb.setAttribute("aria-valuemax", "100");
  const control = i < 2 ? $("pan" + i) : null;
  let pan = control ? Number(control.value) : 0;
  function move(value) {
    pan = clamp(Math.round(value), -100, 100);
    orb.setAttribute("aria-valuenow", pan);
    if (control) {
      control.value = pan;
      control.dispatchEvent(new Event("input", {bubbles:true}));
    } else pans[i].pan.rampTo(pan / 100, .1);
  }
  control?.addEventListener("input", () => {
    pan = Number(control.value);
    orb.setAttribute("aria-valuenow", pan);
  });
  orb.setAttribute("aria-valuenow", pan);
  let drag;
  orb.onpointerdown = e => {
    if (e.button !== 0) return;
    orb.setPointerCapture(e.pointerId);
    const rect = orb.getBoundingClientRect();
    drag = {id:e.pointerId, x:orb.offsetLeft - e.clientX,
      y:orb.offsetTop - e.clientY};
    orb.classList.add("held");
  };
  orb.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    const x = clamp(e.clientX + drag.x, 0, innerWidth);
    const y = clamp(e.clientY + drag.y, 0, innerHeight);
    orb.style.left = x / innerWidth * 100 + "%";
    orb.style.top = y / innerHeight * 100 + "%";
    const bounds = orb.getBoundingClientRect();
    move(200 * (bounds.left + bounds.width/2) / innerWidth - 100);
  };
  orb.onlostpointercapture = () => {
    drag = null;
    orb.classList.remove("held");
  };
  orb.onkeydown = e => {
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    move(pan + (e.key === "ArrowLeft" ? -5 : 5));
    orb.style.left = (pan + 100) / 2 + "%";
  };
});
