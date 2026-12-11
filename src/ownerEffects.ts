export const RICKROLL_VIDEO_URL =
  '/assets/aistudio/ytmp4-Rick-Astley-Never-Gonna-Give-You-Up-Official-Video-4K-Remaster-360p_3a14e2c6.mp4';

export const FORTNITE_VIDEO_URL =
  '/assets/aistudio/fort__online-video-cutter.com__ea46a05d.mp4';

export const FUNNY_VIDEO_URL =
  '/assets/aistudio/funnyvideos__online-video-cutter.com__2cf12eda.mp4';

export const LAGGING_VIDEO_URL =
  '/assets/aistudio/lagging_e3b14d07.mp4';

export interface TagThemeOption {
  name: string;
  color: string;
  img: string;
  cornerImg: string;
}

export const TAG_THEMES: TagThemeOption[] = [
  { name: 'green', color: '#30ff00', img: '/images/omegle-owner/tag/green.png?v=3', cornerImg: '/images/kiwi-logo.png' },
  { name: 'red', color: '#ff0000', img: '/images/omegle-owner/tag/red.png?v=3', cornerImg: '/images/themes/kiwi-red.png' },
  { name: 'orange', color: '#ff5500', img: '/images/omegle-owner/tag/orange.png?v=3', cornerImg: '/images/themes/kiwi-orange.png' },
  { name: 'yellow', color: '#ffea00', img: '/images/omegle-owner/tag/yellow.png?v=3', cornerImg: '/images/themes/kiwi-yellow.png' },
  { name: 'cyan', color: '#00fffb', img: '/images/omegle-owner/tag/cyan.png?v=3', cornerImg: '/images/themes/kiwi-cyan.png' },
  { name: 'blue', color: '#001aff', img: '/images/omegle-owner/tag/blue.png?v=3', cornerImg: '/images/themes/kiwi-blue.png' },
  { name: 'purple', color: '#6f00ff', img: '/images/omegle-owner/tag/purple.png?v=3', cornerImg: '/images/themes/kiwi-purple.png' },
  { name: 'pink', color: '#ff00f2', img: '/images/omegle-owner/tag/pink.png?v=3', cornerImg: '/images/themes/kiwi-pink.png' },
  { name: 'white', color: '#ffffff', img: '/images/omegle-owner/tag/white.png?v=3', cornerImg: '/images/themes/kiwi-white-upload.png' },
];

export type SoundEffectKind =
  | 'boom'
  | 'siren'
  | 'alien'
  | 'ghost'
  | 'virus'
  | 'brainrot'
  | 'flashbang';

export const EFFECT_DURATIONS: Record<SoundEffectKind, number> = {
  boom: 2400,
  siren: 3200,
  alien: 3200,
  ghost: 1400,
  virus: 4200,
  brainrot: 3400,
  flashbang: 2800,
};

export interface ActiveVideoEffects {
  camOn: boolean;
  upsideDown: boolean;
  mirror: boolean;
  pixelate: boolean;
  matrix: boolean;
  rainbow: boolean;
  deepFry: boolean;
  thermal: boolean;
  ownerBadge: boolean;
  tagColor: string;
  rickrollActive: boolean;
  fortniteActive: boolean;
  funnyActive: boolean;
  laggingActive: boolean;
  overlayKind: SoundEffectKind | null;
  overlayStart: number;
  overlayUntil: number;
  scarePhotoIdx: number;
}

export function playEffectSound(
  ctx: AudioContext,
  kind: SoundEffectKind,
  destNode?: MediaStreamAudioDestinationNode | null
): void {
  const now = ctx.currentTime;
  const connectOutput = (node: AudioNode) => {
    node.connect(ctx.destination);
    if (destNode) node.connect(destNode);
  };

  if (kind === 'boom') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.7);
    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain);
    connectOutput(gain);
    osc.start(now);
    osc.stop(now + 1.05);
  } else if (kind === 'siren') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    gain.gain.value = 0.22;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.45;
      osc.frequency.setValueAtTime(i % 2 === 0 ? 660 : 960, t);
      osc.frequency.linearRampToValueAtTime(i % 2 === 0 ? 960 : 660, t + 0.42);
    }
    gain.gain.setValueAtTime(0.22, now + 2.5);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.85);
    osc.connect(gain);
    connectOutput(gain);
    osc.start(now);
    osc.stop(now + 2.9);
  } else if (kind === 'alien') {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 1.4);
    osc.frequency.exponentialRampToValueAtTime(260, now + 2.8);
    lfo.frequency.value = 12;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.9);
    osc.connect(gain);
    connectOutput(gain);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 2.95);
    osc.stop(now + 2.95);
  } else if (kind === 'ghost') {
    fetch('/images/omegle-owner/scare-scream.mp3?v=3')
      .then((r) => r.arrayBuffer())
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        const src = ctx.createBufferSource();
        src.buffer = decoded;
        const g = ctx.createGain();
        g.gain.value = 0.75;
        src.connect(g);
        connectOutput(g);
        src.start();
      })
      .catch(() => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.9);
        gain.gain.setValueAtTime(0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(gain);
        connectOutput(gain);
        osc.start(now);
        osc.stop(now + 1.0);
      });
  } else if (kind === 'virus') {
    for (let i = 0; i < 12; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = i % 2 === 0 ? 950 : 620;
      gain.gain.setValueAtTime(0.22, now + i * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.28 + 0.22);
      osc.connect(gain);
      connectOutput(gain);
      osc.start(now + i * 0.28);
      osc.stop(now + i * 0.28 + 0.24);
    }
  } else if (kind === 'brainrot') {
    const blasts = [0, 0.25, 0.55];
    blasts.forEach((offset, bi) => {
      const dur = bi === 2 ? 0.95 : 0.18;
      [440, 554.37, 659.25].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.linearRampToValueAtTime(freq * 0.97, now + offset + dur);
        gain.gain.setValueAtTime(0.14, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        connectOutput(gain);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      });
    });
  } else if (kind === 'flashbang') {
    const bufferSize = ctx.sampleRate * 0.45;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.1));
    }
    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.6, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    whiteNoise.connect(noiseGain);
    connectOutput(noiseGain);
    whiteNoise.start(now);

    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3400, now);
    ringGain.gain.setValueAtTime(0.18, now);
    ringGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.6);
    ring.connect(ringGain);
    connectOutput(ringGain);
    ring.start(now);
    ring.stop(now + 2.65);
  }
}

export function drawEffectOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number,
  opts: {
    kind: SoundEffectKind | null;
    overlayStart: number;
    overlayUntil: number;
    scareImg?: HTMLImageElement;
    dvdState: { x: number; y: number; vx: number; vy: number };
  }
): void {
  const { kind, overlayStart, overlayUntil, scareImg, dvdState } = opts;
  if (!kind) return;

  if (kind === 'ghost') {
    if (scareImg && scareImg.complete) {
      const jx = (Math.random() - 0.5) * 28;
      const jy = (Math.random() - 0.5) * 28;
      ctx.drawImage(scareImg, jx, jy, w + 30, h + 30);
      if (Math.random() < 0.35) {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.35)';
        ctx.fillRect(0, 0, w, h);
      }
    }
  } else if (kind === 'boom') {
    ctx.strokeStyle = '#ff1a1a';
    ctx.lineWidth = Math.max(4, w * 0.015);
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#d90000';
    ctx.fillRect(24, 24, 112, 30);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('● REC 4K', 34, 45);
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(40, h - 82, w - 80, 52);
    ctx.strokeStyle = '#ffea00';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, h - 82, w - 80, 52);
    ctx.fillStyle = '#ffea00';
    ctx.font = `bold ${Math.max(18, Math.floor(w * 0.045))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT IN 4K 📸', w / 2, h - 46);
  } else if (kind === 'siren') {
    const redPhase = Math.floor(now / 150) % 2 === 0;
    ctx.fillStyle = redPhase ? 'rgba(255, 0, 0, 0.42)' : 'rgba(0, 80, 255, 0.42)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, h / 2 - 36, w, 72);
    ctx.fillStyle = redPhase ? '#ff4444' : '#44aaff';
    ctx.font = `bold ${Math.max(20, Math.floor(w * 0.052))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🚨 FBI OPEN UP 🚨', w / 2, h / 2 + 10);
  } else if (kind === 'alien') {
    ctx.fillStyle = 'rgba(0, 255, 110, 0.28)';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 36, 0);
    ctx.lineTo(w / 2 + 36, 0);
    ctx.lineTo(w - 36, h);
    ctx.lineTo(36, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#30ff00';
    ctx.font = `bold ${Math.max(16, Math.floor(w * 0.042))}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('👽 ABDUCTION IN PROGRESS 🛸', w / 2, 52);
  } else if (kind === 'virus') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, w, h);
    const bx = Math.max(16, w * 0.1);
    const bw = w - bx * 2;
    const by = Math.max(24, h * 0.18);
    const bh = Math.min(250, h * 0.62);
    ctx.fillStyle = '#fff';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#c42b1c';
    ctx.fillRect(bx, by, bw, 38);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.max(14, Math.floor(w * 0.03))}px Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText('⚠ SYSTEM COMPROMISED', bx + 14, by + 25);
    ctx.fillStyle = '#111';
    ctx.font = `${Math.max(12, Math.floor(w * 0.025))}px Arial, sans-serif`;
    ctx.fillText('Remote access active on device.', bx + 16, by + 72);
    ctx.fillText('Uploading C:\\Users\\Passwords...', bx + 16, by + 102);
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(bx + 16, by + 128, bw - 32, 18);
    ctx.fillStyle = '#c42b1c';
    const prog = ((now % 2000) / 2000) * (bw - 32);
    ctx.fillRect(bx + 16, by + 128, prog, 18);
    ctx.fillStyle = '#444';
    ctx.font = `bold ${Math.max(12, Math.floor(w * 0.024))}px monospace`;
    ctx.fillText('TRANSFER IN PROGRESS...', bx + 16, by + 174);
  } else if (kind === 'brainrot') {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = `hsla(${Math.random() * 360}, 100%, 55%, 0.35)`;
      ctx.fillRect(0, Math.random() * h, w, 6 + Math.random() * 14);
    }
    dvdState.x += dvdState.vx;
    dvdState.y += dvdState.vy;
    if (dvdState.x < 10 || dvdState.x > w - 180) dvdState.vx *= -1;
    if (dvdState.y < 10 || dvdState.y > h - 50) dvdState.vy *= -1;
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(dvdState.x, dvdState.y, 170, 44);
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 22px Impact, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AIRHORN 🔊 67', dvdState.x + 85, dvdState.y + 30);
  } else if (kind === 'flashbang') {
    const elapsed = Math.max(0, now - overlayStart);
    const total = Math.max(1, overlayUntil - overlayStart);
    const alpha = Math.max(0, 1 - elapsed / total);
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

export class OwnerMediaPipeline {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pixelCanvas: HTMLCanvasElement;
  private pixelCtx: CanvasRenderingContext2D;
  private rawVideo: HTMLVideoElement;
  private rickVideo: HTMLVideoElement;
  private rickSource: MediaElementAudioSourceNode | null = null;
  private rickGain: GainNode | null = null;
  private fortniteVideo: HTMLVideoElement;
  private fortniteSource: MediaElementAudioSourceNode | null = null;
  private fortniteGain: GainNode | null = null;
  private funnyVideo: HTMLVideoElement;
  private funnySource: MediaElementAudioSourceNode | null = null;
  private funnyGain: GainNode | null = null;
  private laggingVideo: HTMLVideoElement;
  private laggingSource: MediaElementAudioSourceNode | null = null;
  private laggingGain: GainNode | null = null;
  private rawStream: MediaStream | null = null;
  private outputVideoStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micGain: GainNode | null = null;
  private keepAliveOsc: OscillatorNode | null = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;
  private drawTimer: number | null = null;
  private scareImages: HTMLImageElement[] = [];
  private tagImages: Record<string, HTMLImageElement> = {};
  private matrixDrops: number[] = [];
  private rainbowHue = 0;
  private dvdState = { x: 80, y: 120, vx: 6, vy: 4.5 };

  public effects: ActiveVideoEffects = {
    camOn: true,
    upsideDown: false,
    mirror: true,
    pixelate: false,
    matrix: false,
    rainbow: false,
    deepFry: false,
    thermal: false,
    ownerBadge: false,
    tagColor: '#30ff00',
    rickrollActive: false,
    fortniteActive: false,
    funnyActive: false,
    laggingActive: false,
    overlayKind: null,
    overlayStart: 0,
    overlayUntil: 0,
    scarePhotoIdx: 0,
  };

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 640;
    this.canvas.height = 480;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unsupported');
    this.ctx = ctx;

    this.pixelCanvas = document.createElement('canvas');
    this.pixelCanvas.width = 40;
    this.pixelCanvas.height = 30;
    const pCtx = this.pixelCanvas.getContext('2d');
    if (!pCtx) throw new Error('Canvas 2D unsupported');
    this.pixelCtx = pCtx;

    this.rawVideo = document.createElement('video');
    this.rawVideo.muted = true;
    this.rawVideo.playsInline = true;
    this.rawVideo.autoplay = true;

    this.rickVideo = document.createElement('video');
    this.rickVideo.src = RICKROLL_VIDEO_URL;
    this.rickVideo.loop = true;
    this.rickVideo.playsInline = true;
    this.rickVideo.preload = 'auto';
    this.rickVideo.muted = false;

    this.fortniteVideo = document.createElement('video');
    this.fortniteVideo.src = FORTNITE_VIDEO_URL;
    this.fortniteVideo.loop = true;
    this.fortniteVideo.playsInline = true;
    this.fortniteVideo.preload = 'auto';
    this.fortniteVideo.muted = false;

    this.funnyVideo = document.createElement('video');
    this.funnyVideo.src = FUNNY_VIDEO_URL;
    this.funnyVideo.loop = true;
    this.funnyVideo.playsInline = true;
    this.funnyVideo.preload = 'auto';
    this.funnyVideo.muted = false;

    this.laggingVideo = document.createElement('video');
    this.laggingVideo.src = LAGGING_VIDEO_URL;
    this.laggingVideo.loop = true;
    this.laggingVideo.playsInline = true;
    this.laggingVideo.preload = 'auto';
    this.laggingVideo.muted = false;

    for (let i = 1; i <= 2; i++) {
      const img = new Image();
      img.src = `/images/omegle-owner/scare-${i}.jpg`;
      this.scareImages.push(img);
    }

    for (const theme of TAG_THEMES) {
      const tagImg = new Image();
      tagImg.src = theme.img;
      this.tagImages[theme.color] = tagImg;
    }

    for (let i = 0; i < 40; i++) {
      this.matrixDrops.push(Math.floor(Math.random() * 30));
    }
  }

  private ensureAudioGraph(): AudioContext | null {
    if (!this.audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.audioCtx = new AC();
      this.destNode = this.audioCtx.createMediaStreamDestination();

      const silentOsc = this.audioCtx.createOscillator();
      const silentGain = this.audioCtx.createGain();
      silentGain.gain.value = 0;
      silentOsc.connect(silentGain);
      silentGain.connect(this.destNode);
      silentOsc.start();
      this.keepAliveOsc = silentOsc;
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    if (this.audioCtx && !this.rickSource) {
      try {
        this.rickSource = this.audioCtx.createMediaElementSource(this.rickVideo);
        this.rickGain = this.audioCtx.createGain();
        this.rickGain.gain.value = this.effects.rickrollActive ? 0.85 : 0;
        this.rickSource.connect(this.rickGain);
        this.rickGain.connect(this.audioCtx.destination);
        if (this.destNode) {
          this.rickGain.connect(this.destNode);
        }
      } catch {
        // ignore if already attached
      }
    }
    if (this.audioCtx && !this.fortniteSource) {
      try {
        this.fortniteSource = this.audioCtx.createMediaElementSource(this.fortniteVideo);
        this.fortniteGain = this.audioCtx.createGain();
        this.fortniteGain.gain.value = this.effects.fortniteActive ? 0.85 : 0;
        this.fortniteSource.connect(this.fortniteGain);
        this.fortniteGain.connect(this.audioCtx.destination);
        if (this.destNode) {
          this.fortniteGain.connect(this.destNode);
        }
      } catch {
        // ignore if already attached
      }
    }
    if (this.audioCtx && !this.funnySource) {
      try {
        this.funnySource = this.audioCtx.createMediaElementSource(this.funnyVideo);
        this.funnyGain = this.audioCtx.createGain();
        this.funnyGain.gain.value = this.effects.funnyActive ? 0.85 : 0;
        this.funnySource.connect(this.funnyGain);
        this.funnyGain.connect(this.audioCtx.destination);
        if (this.destNode) {
          this.funnyGain.connect(this.destNode);
        }
      } catch {
        // ignore if already attached
      }
    }
    if (this.audioCtx && !this.laggingSource) {
      try {
        this.laggingSource = this.audioCtx.createMediaElementSource(this.laggingVideo);
        this.laggingGain = this.audioCtx.createGain();
        this.laggingGain.gain.value = this.effects.laggingActive ? 0.85 : 0;
        this.laggingSource.connect(this.laggingGain);
        this.laggingGain.connect(this.audioCtx.destination);
        if (this.destNode) {
          this.laggingGain.connect(this.destNode);
        }
      } catch {
        // ignore if already attached
      }
    }
    return this.audioCtx;
  }

  public init(rawStream: MediaStream | null, micMuted: boolean): MediaStream {
    this.rawStream = rawStream;
    if (rawStream && rawStream.getVideoTracks().length > 0) {
      this.rawVideo.srcObject = rawStream;
      this.rawVideo.play().catch(() => {});
    }

    if (!this.drawTimer) {
      this.drawFrame();
      this.drawTimer = window.setInterval(() => this.drawFrame(), 33);
    }

    this.outputVideoStream = this.canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...this.outputVideoStream.getVideoTracks()];

    try {
      const ctx = this.ensureAudioGraph();
      if (ctx && this.destNode) {
        if (rawStream && rawStream.getAudioTracks().length > 0) {
          this.micSource = ctx.createMediaStreamSource(rawStream);
          this.micGain = ctx.createGain();
          this.micGain.gain.value = micMuted ? 0 : 1;
          this.micSource.connect(this.micGain);
          this.micGain.connect(this.destNode);
        }
        tracks.push(...this.destNode.stream.getAudioTracks());
      }
    } catch {
      if (rawStream) {
        tracks.push(...rawStream.getAudioTracks());
      }
    }

    return new MediaStream(tracks);
  }

  public setMicMuted(muted: boolean): void {
    if (this.micGain && this.audioCtx) {
      this.micGain.gain.setTargetAtTime(muted ? 0 : 1, this.audioCtx.currentTime, 0.01);
    }
    if (this.rawStream && !this.micGain) {
      this.rawStream.getAudioTracks().forEach((t) => {
        t.enabled = !muted;
      });
    }
  }

  public setRickroll(active: boolean): void {
    this.effects.rickrollActive = active;
    const ctx = this.ensureAudioGraph();
    if (active) {
      if (this.rickGain && ctx) {
        this.rickGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.02);
      }
      this.rickVideo.currentTime = 0;
      this.rickVideo.play().catch(() => {});
    } else {
      if (this.rickGain && ctx) {
        this.rickGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      }
      this.rickVideo.pause();
    }
  }

  public setFortnite(active: boolean): void {
    this.effects.fortniteActive = active;
    const ctx = this.ensureAudioGraph();
    if (active) {
      if (this.fortniteGain && ctx) {
        this.fortniteGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.02);
      }
      this.fortniteVideo.currentTime = 0;
      this.fortniteVideo.play().catch(() => {});
    } else {
      if (this.fortniteGain && ctx) {
        this.fortniteGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      }
      this.fortniteVideo.pause();
    }
  }

  public setFunny(active: boolean): void {
    this.effects.funnyActive = active;
    const ctx = this.ensureAudioGraph();
    if (active) {
      if (this.funnyGain && ctx) {
        this.funnyGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.02);
      }
      this.funnyVideo.currentTime = 0;
      this.funnyVideo.play().catch(() => {});
    } else {
      if (this.funnyGain && ctx) {
        this.funnyGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      }
      this.funnyVideo.pause();
    }
  }

  public setLagging(active: boolean): void {
    this.effects.laggingActive = active;
    const ctx = this.ensureAudioGraph();
    if (active) {
      if (this.laggingGain && ctx) {
        this.laggingGain.gain.setTargetAtTime(0.85, ctx.currentTime, 0.02);
      }
      this.laggingVideo.currentTime = 0;
      this.laggingVideo.play().catch(() => {});
    } else {
      if (this.laggingGain && ctx) {
        this.laggingGain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      }
      this.laggingVideo.pause();
    }
  }

  public triggerEffect(kind: SoundEffectKind): void {
    const now = Date.now();
    this.effects.overlayKind = kind;
    this.effects.overlayStart = now;
    this.effects.overlayUntil = now + EFFECT_DURATIONS[kind];
    this.effects.scarePhotoIdx = Math.floor(Math.random() * 2);
    const ctx = this.ensureAudioGraph();
    if (ctx) {
      playEffectSound(ctx, kind, this.destNode);
    }
  }

  private drawFrame(): void {
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    const now = Date.now();
    const ef = this.effects;

    if (ef.overlayKind && now > ef.overlayUntil) {
      ef.overlayKind = null;
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = 'none';

    if (ef.laggingActive && this.laggingVideo.readyState >= 2) {
      ctx.drawImage(this.laggingVideo, 0, 0, w, h);
    } else if (ef.funnyActive && this.funnyVideo.readyState >= 2) {
      ctx.drawImage(this.funnyVideo, 0, 0, w, h);
    } else if (ef.fortniteActive && this.fortniteVideo.readyState >= 2) {
      ctx.drawImage(this.fortniteVideo, 0, 0, w, h);
    } else if (ef.rickrollActive && this.rickVideo.readyState >= 2) {
      ctx.drawImage(this.rickVideo, 0, 0, w, h);
    } else if (!ef.camOn) {
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Camera paused by owner', w / 2, h / 2);
    } else {
      const filters: string[] = [];
      if (ef.rainbow) {
        this.rainbowHue = (this.rainbowHue + 12) % 360;
        filters.push(`hue-rotate(${this.rainbowHue}deg) saturate(260%)`);
      }
      if (ef.matrix) {
        filters.push('sepia(100%) hue-rotate(70deg) saturate(420%) contrast(135%)');
      }
      if (ef.deepFry) {
        filters.push('contrast(280%) saturate(440%) brightness(118%)');
      }
      if (ef.thermal) {
        filters.push('invert(100%) hue-rotate(180deg) saturate(380%) contrast(160%)');
      }
      ctx.filter = filters.length ? filters.join(' ') : 'none';

      ctx.save();
      ctx.translate(ef.mirror ? w : 0, ef.upsideDown ? h : 0);
      ctx.scale(ef.mirror ? -1 : 1, ef.upsideDown ? -1 : 1);

      const hasVideo =
        this.rawStream &&
        this.rawStream.getVideoTracks().length > 0 &&
        this.rawVideo.readyState >= 2;

      if (hasVideo) {
        if (ef.pixelate) {
          this.pixelCtx.drawImage(
            this.rawVideo,
            0,
            0,
            this.pixelCanvas.width,
            this.pixelCanvas.height
          );
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.pixelCanvas, 0, 0, w, h);
          ctx.imageSmoothingEnabled = true;
        } else {
          ctx.drawImage(this.rawVideo, 0, 0, w, h);
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#111418');
        grad.addColorStop(1, '#1d242b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    ctx.filter = 'none';

    if (ef.matrix) {
      ctx.fillStyle = 'rgba(0, 20, 0, 0.25)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#30ff00';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'left';
      const chars = '01KIWIOMEGLE#$%@';
      for (let i = 0; i < this.matrixDrops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 16, this.matrixDrops[i] * 16);
        if (this.matrixDrops[i] * 16 > h && Math.random() > 0.92) {
          this.matrixDrops[i] = 0;
        }
        this.matrixDrops[i]++;
      }
    }

    if (ef.ownerBadge) {
      ctx.fillStyle = ef.tagColor || '#30ff00';
      ctx.beginPath();
      ctx.roundRect(14, 14, 108, 34, 8);
      ctx.fill();
      const tagImg = this.tagImages[ef.tagColor] || this.tagImages['#30ff00'];
      if (tagImg && tagImg.complete) {
        ctx.drawImage(tagImg, 20, 19, 24, 24);
      }
      ctx.fillStyle = '#000';
      ctx.font = 'bold 20px Inter, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('owner', 49, 38);
    }

    drawEffectOverlay(ctx, w, h, now, {
      kind: ef.overlayKind,
      overlayStart: ef.overlayStart,
      overlayUntil: ef.overlayUntil,
      scareImg: this.scareImages[ef.scarePhotoIdx],
      dvdState: this.dvdState,
    });

    ctx.restore();
  }

  public dispose(): void {
    if (this.drawTimer !== null) {
      window.clearInterval(this.drawTimer);
      this.drawTimer = null;
    }
    this.rickVideo.pause();
    this.rickVideo.src = '';
    this.fortniteVideo.pause();
    this.fortniteVideo.src = '';
    this.funnyVideo.pause();
    this.funnyVideo.src = '';
    this.laggingVideo.pause();
    this.laggingVideo.src = '';
    if (this.keepAliveOsc) {
      try {
        this.keepAliveOsc.stop();
      } catch {
        // ignore
      }
      this.keepAliveOsc = null;
    }
    if (this.outputVideoStream) {
      this.outputVideoStream.getTracks().forEach((t) => t.stop());
      this.outputVideoStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.rawVideo.srcObject = null;
    this.rawStream = null;
  }
}
