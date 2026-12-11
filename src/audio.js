// All sounds are synthesized locally. The ambience stops when the expedition pauses.
export class FieldAudio {
  constructor(){this.volume=.65;this.active=false;this.lastBeacon=-100;this.nextFoot=0;}
  async unlock(){
    try{
      if(!this.ctx){
        this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        const c=this.ctx;this.master=c.createGain();this.master.gain.value=this.volume*.45;this.master.connect(c.destination);
        const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const data=buffer.getChannelData(0);
        let last=0;for(let i=0;i<data.length;i++){last=(last+(Math.random()*2-1)*.045)/1.025;data[i]=last*3.2;}
        this.noise=buffer;const wind=c.createBufferSource();wind.buffer=buffer;wind.loop=true;
        this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=680;
        this.bed=c.createGain();this.bed.gain.value=0;wind.connect(this.filter).connect(this.bed).connect(this.master);wind.start();
        const motor=c.createOscillator();motor.type='sine';motor.frequency.value=53;
        this.hum=c.createGain();this.hum.gain.value=0;motor.connect(this.hum).connect(this.master);motor.start();
      }
      if(this.ctx.state==='suspended')await this.ctx.resume();
    }catch{/* Captions and receiver indicators work without an audio device. */}
  }
  setVolume(v){this.volume=v;if(this.master)this.master.gain.setTargetAtTime(v*.45,this.ctx.currentTime,.06);}
  pause(){this.active=false;if(this.bed){this.bed.gain.setTargetAtTime(0,this.ctx.currentTime,.07);this.hum.gain.setTargetAtTime(0,this.ctx.currentTime,.07);}}
  ambient(s,env,inside){
    if(!this.ctx)return;this.active=true;const t=this.ctx.currentTime;
    this.bed.gain.setTargetAtTime((inside?.09:.22)+env.rain*.21,t,.55);
    this.filter.frequency.setTargetAtTime((inside?330:760)+env.rain*2400+Math.sin(s.time*.15)*130,t,.5);
    this.hum.gain.setTargetAtTime(s.player.y< -1?.17:.034,t,.3);
    if(this.nextFoot>s.time+2)this.nextFoot=0;
    const threat=s.listeners.filter(w=>w.hp>0&&w.mode==='chase').sort((a,b)=>Math.hypot(a.x-s.player.x,a.z-s.player.z)-Math.hypot(b.x-s.player.x,b.z-s.player.z))[0];
    if(threat&&s.time>=this.nextFoot){
      const p=s.player,dx=threat.x-p.x,dz=threat.z-p.z,d=Math.hypot(dx,dz);
      if(d<24){const pan=(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/Math.max(1,d);
        this.tone(134,54,.14,.22*(1-d/28),'triangle',0,Math.max(-1,Math.min(1,pan)));
        this.nextFoot=s.time+.39;
      }
    }
    if(s.time<this.lastBeacon)this.lastBeacon=s.time;
    if(s.time-this.lastBeacon>18){this.lastBeacon=s.time;
      const w=s.listeners.find(w=>w.hp>0&&Math.hypot(w.x-s.player.x,w.z-s.player.z)<19&&w.mode!=='quiet');
      if(w)this.tone(352,302,.19,.10,'triangle',0,Math.max(-1,Math.min(1,(w.x-s.player.x)/12)));
      else this.tone(s.ending==='broadcast'?155:109,108,1.9,.055,'sine',0,-.62);
    }
  }
  tone(hz,end,d,gain,type='sine',delay=0,pan=0){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.001,gain),t+Math.min(.023,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);const p=c.createStereoPanner?c.createStereoPanner():null;if(p){p.pan.value=pan;g.connect(p).connect(this.master);}else g.connect(this.master);
    o.start(t);o.stop(t+d+.01);o.onended=()=>{o.disconnect();g.disconnect();p?.disconnect();};
  }
  grit(freq,duration,vol){
    if(!this.ctx)return;const c=this.ctx,t=c.currentTime,n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
    n.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=.6;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    n.connect(f).connect(g).connect(this.master);n.start(t,Math.random());n.stop(t+duration);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
  }
  play(type,detail){
    if(type==='shot'){
      const pistol=detail.weapon==='pistol';this.grit(pistol?1650:1100,.16,.94);
      this.tone(pistol?188:143,37,.19,.47,'triangle');this.tone(494,115,.082,.18,'sawtooth');
      this.tone(95,52,.25,.075,'triangle',detail.inside?.07:.18);
      if(detail.hit){this.tone(detail.killed?780:1120,detail.killed?176:660,.18,.16,'sine',.045);}return;
    }
    if(type==='incoming'||type==='charge'){
      const pan=detail?.direction==='left'?-.7:detail?.direction==='right'?.7:0;
      this.tone(210,315,.24,.21,'triangle',0,pan);this.tone(460,350,.22,.13,'triangle',.22,pan);return;
    }
    if(type==='reload'||type==='loaded'||type==='empty'){this.grit(type==='empty'?2350:1490,.12,.49);this.tone(type==='loaded'?480:280,182,.075,.12,'triangle');return;}
    if(type==='vault'){this.grit(840,.24,.51);this.tone(120,55,.13,.17,'triangle',.14);return;}
    if(type==='step'){this.grit(detail==='earth'?750:1200,.14,.68);this.tone(85,37,.10,.18);return;}
    if(type==='ping'||type==='clone'){
      this.tone(type==='ping'?680:530,265,.56,.27);this.tone(528,486,1.05,.14,'sine',.24,-.45);this.tone(397,386,1.4,.09,'sine',.46,.58);
    }else if(type==='arc'||type==='ghostArc'){this.tone(310,40,.24,.37,'sawtooth');this.grit(2100,.20,.47);}
    else if(type==='hit'||type==='land'||type==='jump'){this.grit(type==='hit'?380:700,.17,.62);this.tone(85,34,.16,.21);}
    else if(type==='alert'){this.tone(289,370,.23,.17,'square');this.tone(350,280,.26,.10,'triangle',.27);}
    else if(['mission','discover','ending','craft','loot','use','recover'].includes(type)){
      this.tone(294,294,.45,.13,'sine');this.tone(440,440,.77,.12,'sine',.13);
      if(type==='ending')this.tone(586,586,1.5,.17,'sine',.45);
    }
  }
}
