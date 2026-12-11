import React, { useEffect, useRef, useState } from 'react';
import {
  drawEffectOverlay,
  EFFECT_DURATIONS,
  FORTNITE_VIDEO_URL,
  FUNNY_VIDEO_URL,
  LAGGING_VIDEO_URL,
  OwnerMediaPipeline,
  playEffectSound,
  RICKROLL_VIDEO_URL,
  SoundEffectKind,
  TAG_THEMES,
} from './ownerEffects';

declare global {
  interface Window {
    KIWI_SERVER?: string;
    kiwiFakeVirus?: (opts?: { visual?: boolean; sound?: boolean }) => void;
  }
}

interface ChatMessage {
  id: number;
  cls: 'you' | 'stranger' | 'status' | 'owner';
  who?: string;
  text: string;
}

const SCARE_PHOTOS = 2;
const OWNER_KEY = 'kiwi-omegle-owner';
const TAG_KEY = 'kiwi-omegle-owner-tag';
const THEME_KEY = 'kiwi-homepage-theme';

function storeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

function storeSet(k: string, v: string | null): void {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    // ignore
  }
}

function scarePhoto(n?: number): number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= SCARE_PHOTOS ? n : 1;
}

function scareSrc(n?: number): string {
  return `/images/omegle-owner/scare-${scarePhoto(n)}.jpg`;
}

function getChatId(): string {
  let id = storeGet('kiwi-chat-id');
  if (!/^[a-z0-9]{24}$/.test(id || '')) {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    id = Array.from(bytes, (b) => alphabet[b % 36]).join('');
    storeSet('kiwi-chat-id', id);
  }
  return id as string;
}

function getWsUrl(): string {
  const ks = new URLSearchParams(location.search).get('ks');
  const kiwiServer = ks || window.KIWI_SERVER;
  if (kiwiServer) {
    try {
      const u = new URL(kiwiServer);
      return `${u.protocol === 'https:' ? 'wss:' : 'ws:'}//${u.host}/ws`;
    } catch {
      // ignore
    }
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export default function App() {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const strangerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strangerPixelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const incomingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);
  const ownerFlagImgRef = useRef<HTMLImageElement | null>(null);
  const scareBoxRef = useRef<HTMLDivElement | null>(null);
  const scareImgRef = useRef<HTMLImageElement | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const rawStreamRef = useRef<MediaStream | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pipelineRef = useRef<OwnerMediaPipeline | null>(null);
  const theirAudioCtxRef = useRef<AudioContext | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const startAttemptRef = useRef(0);
  const msgIdRef = useRef(1);
  const scareTimerRef = useRef<number>(0);
  const scareAudioRef = useRef<HTMLAudioElement | null>(null);
  const preloadedRef = useRef(false);
  const pendingOwnerLoginRef = useRef('');

  const [started, setStarted] = useState(false);
  const [connected, setConnected] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [localHasVideo, setLocalHasVideo] = useState(false);
  const [strangerOwner, setStrangerOwner] = useState(false);
  const [strangerFlipped, setStrangerFlipped] = useState(false);

  // Actual Kiwi Owner auth + My Stream WebRTC controls
  const [isOwner, setIsOwner] = useState(() => Boolean(storeGet(OWNER_KEY)));
  const [ownerTag, setOwnerTag] = useState(() => storeGet(TAG_KEY) === '1');
  const [tagColor, setTagColor] = useState(() => storeGet(THEME_KEY) || '#30ff00');
  const [ownerCam, setOwnerCam] = useState(true);
  const [ownerMute, setOwnerMute] = useState(false);
  const [ownerFlip, setOwnerFlip] = useState(false);
  const [ownerMirror, setOwnerMirror] = useState(true);
  const [ownerPixelate, setOwnerPixelate] = useState(false);
  const [ownerMatrix, setOwnerMatrix] = useState(false);
  const [ownerRainbow, setOwnerRainbow] = useState(false);
  const [ownerDeepFry, setOwnerDeepFry] = useState(false);
  const [ownerThermal, setOwnerThermal] = useState(false);
  const [myRickroll, setMyRickroll] = useState(false);
  const [myFortnite, setMyFortnite] = useState(false);
  const [myFunny, setMyFunny] = useState(false);
  const [myLagging, setMyLagging] = useState(false);

  // Their Screen (Stranger View) local toggles
  const [theirCamOff, setTheirCamOff] = useState(false);
  const [theirMute, setTheirMute] = useState(false);
  const [theirFlip, setTheirFlip] = useState(false);
  const [theirMirror, setTheirMirror] = useState(false);
  const [theirPixelate, setTheirPixelate] = useState(false);
  const [theirMatrix, setTheirMatrix] = useState(false);
  const [theirRainbow, setTheirRainbow] = useState(false);
  const [theirDeepFry, setTheirDeepFry] = useState(false);
  const [theirThermal, setTheirThermal] = useState(false);
  const [theirRickroll, setTheirRickroll] = useState(false);
  const [theirFortnite, setTheirFortnite] = useState(false);
  const [theirFunny, setTheirFunny] = useState(false);
  const [theirLagging, setTheirLagging] = useState(false);
  const [theirOverlay, setTheirOverlay] = useState<{
    kind: SoundEffectKind | null;
    start: number;
    until: number;
    photoIdx: number;
  }>({ kind: null, start: 0, until: 0, photoIdx: 0 });

  // Incoming remote screen effects triggered by connected peer
  const [incomingRickroll, setIncomingRickroll] = useState(false);
  const [incomingFortnite, setIncomingFortnite] = useState(false);
  const [incomingFunny, setIncomingFunny] = useState(false);
  const [incomingLagging, setIncomingLagging] = useState(false);
  const [incomingOverlay, setIncomingOverlay] = useState<{
    kind: SoundEffectKind | null;
    start: number;
    until: number;
    photoIdx: number;
  }>({ kind: null, start: 0, until: 0, photoIdx: 0 });
  const [incomingCamOff, setIncomingCamOff] = useState(false);
  const [incomingMute, setIncomingMute] = useState(false);
  const [incomingFlip, setIncomingFlip] = useState(false);
  const [incomingMirror, setIncomingMirror] = useState(false);
  const [incomingPixelate, setIncomingPixelate] = useState(false);
  const [incomingMatrix, setIncomingMatrix] = useState(false);
  const [incomingRainbow, setIncomingRainbow] = useState(false);
  const [incomingDeepFry, setIncomingDeepFry] = useState(false);
  const [incomingThermal, setIncomingThermal] = useState(false);
  const [incomingOwnerTag, setIncomingOwnerTag] = useState(false);

  const [gamesOnly, setGamesOnly] = useState(() => storeGet('kiwi-games-only') === '1');
  const [modeReady, setModeReady] = useState(true);

  const [scareActive, setScareActive] = useState(false);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, cls: 'status', text: 'Click the Start button to begin chatting.' },
  ]);

  const startedRef = useRef(started);
  const connectedRef = useRef(connected);
  const isOwnerRef = useRef(isOwner);
  const ownerTagRef = useRef(ownerTag);
  const tagColorRef = useRef(tagColor);
  const ownerCamRef = useRef(ownerCam);
  const ownerMuteRef = useRef(ownerMute);
  const ownerFlipRef = useRef(ownerFlip);
  const ownerMirrorRef = useRef(ownerMirror);
  const ownerPixelateRef = useRef(ownerPixelate);
  const ownerMatrixRef = useRef(ownerMatrix);
  const ownerRainbowRef = useRef(ownerRainbow);
  const ownerDeepFryRef = useRef(ownerDeepFry);
  const ownerThermalRef = useRef(ownerThermal);
  const myRickrollRef = useRef(myRickroll);
  const myFortniteRef = useRef(myFortnite);
  const myFunnyRef = useRef(myFunny);
  const myLaggingRef = useRef(myLagging);

  startedRef.current = started;
  connectedRef.current = connected;
  isOwnerRef.current = isOwner;
  ownerTagRef.current = ownerTag;
  tagColorRef.current = tagColor;
  ownerCamRef.current = ownerCam;
  ownerMuteRef.current = ownerMute;
  ownerFlipRef.current = ownerFlip;
  ownerMirrorRef.current = ownerMirror;
  ownerPixelateRef.current = ownerPixelate;
  ownerMatrixRef.current = ownerMatrix;
  ownerRainbowRef.current = ownerRainbow;
  ownerDeepFryRef.current = ownerDeepFry;
  ownerThermalRef.current = ownerThermal;
  myRickrollRef.current = myRickroll;
  myFortniteRef.current = myFortnite;
  myFunnyRef.current = myFunny;
  myLaggingRef.current = myLagging;

  const theirScareImgsRef = useRef<HTMLImageElement[]>([]);
  const theirMatrixDropsRef = useRef<number[]>(
    Array.from({ length: 30 }, () => Math.floor(Math.random() * 25))
  );
  const theirDvdRef = useRef({ x: 40, y: 60, vx: 4.5, vy: 3.5 });
  const incomingDvdRef = useRef({ x: 80, y: 90, vx: 6, vy: 4.5 });

  useEffect(() => {
    theirScareImgsRef.current = [1, 2].map((n) => {
      const img = new Image();
      img.src = scareSrc(n);
      return img;
    });
  }, []);

  const appendLog = (cls: ChatMessage['cls'], who: string | undefined, text: string) => {
    const id = msgIdRef.current++;
    setMessages((prev) => [...prev, { id, cls, who, text }]);
  };

  const resetLogTo = (cls: ChatMessage['cls'], text: string) => {
    const id = msgIdRef.current++;
    setMessages([{ id, cls, text }]);
  };

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [messages]);

  const applyTagTheme = (color: string) => {
    const found = TAG_THEMES.find((t) => t.color === color.toLowerCase()) || TAG_THEMES[0];
    setTagColor(found.color);
    storeSet(THEME_KEY, found.color);
    document.documentElement.style.setProperty('--kiwi-tag', found.color);
    document.querySelectorAll<HTMLImageElement>('img.kiwi-tag-logo').forEach((img) => {
      img.src = found.img;
    });
    if (pipelineRef.current) {
      pipelineRef.current.effects.tagColor = found.color;
    }
  };

  useEffect(() => {
    applyTagTheme(tagColor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (window.parent !== window) {
      try {
        const hasClass = window.parent.document.documentElement.classList.contains('kiwi-games-only');
        setGamesOnly(hasClass);
      } catch {
        // ignore
      }
      const onMessage = (event: MessageEvent) => {
        if (
          event.source !== window.parent ||
          !event.data ||
          event.data.type !== 'kiwi-omegle-theme' ||
          typeof event.data.gamesOnly !== 'boolean'
        ) {
          return;
        }
        setGamesOnly(event.data.gamesOnly);
        setModeReady(true);
      };
      window.addEventListener('message', onMessage);
      window.parent.postMessage({ type: 'kiwi-omegle-theme-request' }, '*');
      return () => window.removeEventListener('message', onMessage);
    }
    return undefined;
  }, []);

  // Sync live owner toggles into outgoing pipeline
  useEffect(() => {
    const pipe = pipelineRef.current;
    if (!pipe) return;
    pipe.effects.camOn = ownerCam || !isOwner;
    pipe.effects.upsideDown = isOwner && ownerFlip;
    pipe.effects.mirror = ownerMirror;
    pipe.effects.pixelate = isOwner && ownerPixelate;
    pipe.effects.matrix = isOwner && ownerMatrix;
    pipe.effects.rainbow = isOwner && ownerRainbow;
    pipe.effects.deepFry = isOwner && ownerDeepFry;
    pipe.effects.thermal = isOwner && ownerThermal;
    pipe.effects.ownerBadge = isOwner && ownerTag;
    pipe.effects.tagColor = tagColor;
    pipe.setMicMuted(ownerMute);
  }, [
    isOwner,
    ownerTag,
    tagColor,
    ownerCam,
    ownerMute,
    ownerFlip,
    ownerMirror,
    ownerPixelate,
    ownerMatrix,
    ownerRainbow,
    ownerDeepFry,
    ownerThermal,
  ]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = theirMute || incomingMute;
    }
  }, [theirMute, incomingMute]);

  // Render Stranger Screen canvas overlay (pixelate, matrix rain, and active prank overlays on stranger's camera)
  useEffect(() => {
    const needCanvas = theirPixelate || theirMatrix || theirOverlay.kind !== null;
    if (!needCanvas) return undefined;

    if (!strangerPixelCanvasRef.current) {
      const pc = document.createElement('canvas');
      pc.width = 40;
      pc.height = 30;
      strangerPixelCanvasRef.current = pc;
    }

    const drawStrangerCanvas = () => {
      const canvas = strangerCanvasRef.current;
      const vid = remoteVideoRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width) || 320);
      const h = Math.max(240, Math.round(rect.height) || 240);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const now = Date.now();
      if (theirOverlay.kind && now > theirOverlay.until) {
        setTheirOverlay((prev) => ({ ...prev, kind: null }));
      }

      ctx.clearRect(0, 0, w, h);

      if (theirPixelate && !theirCamOff && vid && vid.readyState >= 2 && strangerPixelCanvasRef.current) {
        const pCanvas = strangerPixelCanvasRef.current;
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          ctx.save();
          const filters: string[] = [];
          if (theirDeepFry) filters.push('contrast(280%) saturate(440%) brightness(118%)');
          if (theirThermal) filters.push('invert(100%) hue-rotate(180deg) saturate(380%) contrast(160%)');
          if (theirMatrix) filters.push('sepia(100%) hue-rotate(70deg) saturate(420%) contrast(135%)');
          if (theirRainbow) filters.push(`hue-rotate(${(now / 12) % 360}deg) saturate(260%)`);
          ctx.filter = filters.length ? filters.join(' ') : 'none';

          const flipX = strangerFlipped !== theirMirror;
          ctx.translate(flipX ? w : 0, theirFlip ? h : 0);
          ctx.scale(flipX ? -1 : 1, theirFlip ? -1 : 1);

          pCtx.drawImage(vid, 0, 0, pCanvas.width, pCanvas.height);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(pCanvas, 0, 0, w, h);
          ctx.imageSmoothingEnabled = true;
          ctx.restore();
        }
      }

      if (theirMatrix) {
        ctx.fillStyle = 'rgba(0, 20, 0, 0.24)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#30ff00';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        const chars = '01KIWIOMEGLE#$%@';
        const drops = theirMatrixDropsRef.current;
        for (let i = 0; i < drops.length; i++) {
          const ch = chars[Math.floor(Math.random() * chars.length)];
          ctx.fillText(ch, i * 14, drops[i] * 14);
          if (drops[i] * 14 > h && Math.random() > 0.92) drops[i] = 0;
          drops[i]++;
        }
      }

      if (theirOverlay.kind) {
        drawEffectOverlay(ctx, w, h, now, {
          kind: theirOverlay.kind,
          overlayStart: theirOverlay.start,
          overlayUntil: theirOverlay.until,
          scareImg: theirScareImgsRef.current[theirOverlay.photoIdx],
          dvdState: theirDvdRef.current,
        });
      }
    };

    drawStrangerCanvas();
    const timer = window.setInterval(drawStrangerCanvas, 33);
    return () => window.clearInterval(timer);
  }, [
    theirPixelate,
    theirMatrix,
    theirOverlay,
    theirCamOff,
    theirDeepFry,
    theirThermal,
    theirRainbow,
    theirMirror,
    theirFlip,
    strangerFlipped,
  ]);

  // Render full-screen incoming prank overlay ONLY when triggered by connected peer
  useEffect(() => {
    if (!incomingOverlay.kind) return undefined;
    const drawIncoming = () => {
      const canvas = incomingCanvasRef.current;
      if (!canvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const now = Date.now();
      if (incomingOverlay.kind && now > incomingOverlay.until) {
        setIncomingOverlay((prev) => ({ ...prev, kind: null }));
        return;
      }
      ctx.clearRect(0, 0, w, h);
      drawEffectOverlay(ctx, w, h, now, {
        kind: incomingOverlay.kind,
        overlayStart: incomingOverlay.start,
        overlayUntil: incomingOverlay.until,
        scareImg: theirScareImgsRef.current[incomingOverlay.photoIdx],
        dvdState: incomingDvdRef.current,
      });
    };
    drawIncoming();
    const timer = window.setInterval(drawIncoming, 33);
    return () => window.clearInterval(timer);
  }, [incomingOverlay]);

  const wsSend = (data: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  };

  const dcSend = (data: Record<string, unknown>) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === 'open') {
      try {
        dc.send(JSON.stringify(data));
      } catch {
        // ignore
      }
    }
  };

  const preloadScares = () => {
    if (preloadedRef.current) return;
    preloadedRef.current = true;
    for (let n = 1; n <= SCARE_PHOTOS; n++) {
      const i = new Image();
      i.src = scareSrc(n);
    }
    const audio = new Audio('/images/omegle-owner/scare-scream.mp3?v=3');
    audio.preload = 'auto';
    audio.volume = 1;
    scareAudioRef.current = audio;
  };

  const syncPipelineEffects = (pipe: OwnerMediaPipeline) => {
    pipe.effects.camOn = ownerCamRef.current || !isOwnerRef.current;
    pipe.effects.upsideDown = isOwnerRef.current && ownerFlipRef.current;
    pipe.effects.mirror = ownerMirrorRef.current;
    pipe.effects.pixelate = isOwnerRef.current && ownerPixelateRef.current;
    pipe.effects.matrix = isOwnerRef.current && ownerMatrixRef.current;
    pipe.effects.rainbow = isOwnerRef.current && ownerRainbowRef.current;
    pipe.effects.deepFry = isOwnerRef.current && ownerDeepFryRef.current;
    pipe.effects.thermal = isOwnerRef.current && ownerThermalRef.current;
    pipe.effects.ownerBadge = isOwnerRef.current && ownerTagRef.current;
    pipe.effects.tagColor = tagColorRef.current;
    pipe.effects.rickrollActive = myRickrollRef.current;
    pipe.effects.fortniteActive = myFortniteRef.current;
    pipe.effects.funnyActive = myFunnyRef.current;
    pipe.effects.laggingActive = myLaggingRef.current;
  };

  const ensureLocalPipeline = (): OwnerMediaPipeline => {
    if (pipelineRef.current) return pipelineRef.current;
    const pipe = new OwnerMediaPipeline();
    syncPipelineEffects(pipe);
    const previewStream = pipe.init(rawStreamRef.current, ownerMuteRef.current);
    pipelineRef.current = pipe;
    localStreamRef.current = previewStream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = previewStream;
      localVideoRef.current.play().catch(() => {});
    }
    setLocalHasVideo(true);
    return pipe;
  };

  const playSoundOnce = (kind: SoundEffectKind) => {
    if (!theirAudioCtxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) theirAudioCtxRef.current = new AC();
    }
    const ctx = theirAudioCtxRef.current;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      playEffectSound(ctx, kind);
    }
  };

  const triggerMyStreamEffect = (kind: SoundEffectKind) => {
    preloadScares();
    const pipe = ensureLocalPipeline();
    pipe.triggerEffect(kind);
    if ((kind === 'ghost' || kind === 'virus') && connectedRef.current) {
      wsSend({ type: 'jumpscare', kind });
    }
  };

  const toggleMyRickroll = () => {
    const next = !myRickroll;
    setMyRickroll(next);
    if (next) {
      if (myFortnite) {
        setMyFortnite(false);
        if (pipelineRef.current) pipelineRef.current.setFortnite(false);
      }
      if (myFunny) {
        setMyFunny(false);
        if (pipelineRef.current) pipelineRef.current.setFunny(false);
      }
      if (myLagging) {
        setMyLagging(false);
        if (pipelineRef.current) pipelineRef.current.setLagging(false);
      }
    }
    const pipe = ensureLocalPipeline();
    pipe.setRickroll(next);
  };

  const toggleMyFortnite = () => {
    const next = !myFortnite;
    setMyFortnite(next);
    if (next) {
      if (myRickroll) {
        setMyRickroll(false);
        if (pipelineRef.current) pipelineRef.current.setRickroll(false);
      }
      if (myFunny) {
        setMyFunny(false);
        if (pipelineRef.current) pipelineRef.current.setFunny(false);
      }
      if (myLagging) {
        setMyLagging(false);
        if (pipelineRef.current) pipelineRef.current.setLagging(false);
      }
    }
    const pipe = ensureLocalPipeline();
    pipe.setFortnite(next);
  };

  const toggleMyFunny = () => {
    const next = !myFunny;
    setMyFunny(next);
    if (next) {
      if (myRickroll) {
        setMyRickroll(false);
        if (pipelineRef.current) pipelineRef.current.setRickroll(false);
      }
      if (myFortnite) {
        setMyFortnite(false);
        if (pipelineRef.current) pipelineRef.current.setFortnite(false);
      }
      if (myLagging) {
        setMyLagging(false);
        if (pipelineRef.current) pipelineRef.current.setLagging(false);
      }
    }
    const pipe = ensureLocalPipeline();
    pipe.setFunny(next);
  };

  const toggleMyLagging = () => {
    const next = !myLagging;
    setMyLagging(next);
    if (next) {
      if (myRickroll) {
        setMyRickroll(false);
        if (pipelineRef.current) pipelineRef.current.setRickroll(false);
      }
      if (myFortnite) {
        setMyFortnite(false);
        if (pipelineRef.current) pipelineRef.current.setFortnite(false);
      }
      if (myFunny) {
        setMyFunny(false);
        if (pipelineRef.current) pipelineRef.current.setFunny(false);
      }
    }
    const pipe = ensureLocalPipeline();
    pipe.setLagging(next);
  };

  const toggleTheirRickroll = () => {
    const next = !theirRickroll;
    setTheirRickroll(next);
    if (next) {
      if (theirFortnite) setTheirFortnite(false);
      if (theirFunny) setTheirFunny(false);
      if (theirLagging) setTheirLagging(false);
    }
    dcSend({ type: 'their_rickroll', on: next });
    wsSend({ type: 'their_rickroll', on: next });
  };

  const toggleTheirFortnite = () => {
    const next = !theirFortnite;
    setTheirFortnite(next);
    if (next) {
      if (theirRickroll) setTheirRickroll(false);
      if (theirFunny) setTheirFunny(false);
      if (theirLagging) setTheirLagging(false);
    }
    dcSend({ type: 'their_fortnite', on: next });
    wsSend({ type: 'their_fortnite', on: next });
  };

  const toggleTheirFunny = () => {
    const next = !theirFunny;
    setTheirFunny(next);
    if (next) {
      if (theirRickroll) setTheirRickroll(false);
      if (theirFortnite) setTheirFortnite(false);
      if (theirLagging) setTheirLagging(false);
    }
    dcSend({ type: 'their_funny', on: next });
    wsSend({ type: 'their_funny', on: next });
  };

  const toggleTheirLagging = () => {
    const next = !theirLagging;
    setTheirLagging(next);
    if (next) {
      if (theirRickroll) setTheirRickroll(false);
      if (theirFortnite) setTheirFortnite(false);
      if (theirFunny) setTheirFunny(false);
    }
    dcSend({ type: 'their_lagging', on: next });
    wsSend({ type: 'their_lagging', on: next });
  };

  const triggerTheirScreenEffect = (kind: SoundEffectKind) => {
    preloadScares();
    const now = Date.now();
    setTheirOverlay({
      kind,
      start: now,
      until: now + EFFECT_DURATIONS[kind],
      photoIdx: Math.floor(Math.random() * 2),
    });
    if (!theirMute) {
      playSoundOnce(kind);
    }
    dcSend({ type: 'their_effect', kind });
    wsSend({ type: 'their_effect', kind });
  };

  // Exact basket.us.com full-screen jumpscare / fake virus handler
  const triggerActualOwnerScare = (kind: 'ghost' | 'virus', photo?: number) => {
    if (kind === 'virus') {
      const inKiwi = window.parent !== window;
      if (window.kiwiFakeVirus) {
        window.kiwiFakeVirus({ visual: !inKiwi, sound: true });
      }
      if (inKiwi) {
        try {
          window.parent.postMessage({ type: 'kiwi-omegle-jumpscare', kind }, '*');
        } catch {
          // ignore
        }
      }
      return;
    }

    preloadScares();
    window.clearTimeout(scareTimerRef.current);
    const chosen = scarePhoto(photo ?? (Math.random() < 0.5 ? 1 : 2));
    if (scareImgRef.current) {
      scareImgRef.current.src = scareSrc(chosen);
    }
    setScareActive(true);
    const box = scareBoxRef.current;
    if (box) {
      box.classList.remove('go');
      void box.offsetWidth;
      box.classList.add('go');
    }
    try {
      if (scareAudioRef.current) {
        scareAudioRef.current.currentTime = 0;
        scareAudioRef.current.play().catch(() => {});
      }
    } catch {
      // ignore
    }
    scareTimerRef.current = window.setTimeout(() => {
      setScareActive(false);
      box?.classList.remove('go');
    }, 1000);
  };

  const wireDataChannel = (dc: RTCDataChannel) => {
    dcRef.current = dc;
    dc.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as Record<string, unknown>;
        if (msg.type === 'their_effect' && typeof msg.kind === 'string') {
          const kind = msg.kind as SoundEffectKind;
          if (kind === 'ghost' || kind === 'virus') {
            triggerActualOwnerScare(kind);
          } else if (EFFECT_DURATIONS[kind]) {
            const now = Date.now();
            setIncomingOverlay({
              kind,
              start: now,
              until: now + EFFECT_DURATIONS[kind],
              photoIdx: Math.floor(Math.random() * 2),
            });
            playSoundOnce(kind);
          }
        } else if (msg.type === 'their_rickroll') {
          setIncomingRickroll(Boolean(msg.on));
        } else if (msg.type === 'their_fortnite') {
          setIncomingFortnite(Boolean(msg.on));
        } else if (msg.type === 'their_funny') {
          setIncomingFunny(Boolean(msg.on));
        } else if (msg.type === 'their_lagging') {
          setIncomingLagging(Boolean(msg.on));
        } else if (msg.type === 'their_toggle' && typeof msg.key === 'string') {
          const k = msg.key;
          const v = Boolean(msg.value);
          if (k === 'camOff') setIncomingCamOff(v);
          else if (k === 'mute') setIncomingMute(v);
          else if (k === 'flip') setIncomingFlip(v);
          else if (k === 'mirror') setIncomingMirror(v);
          else if (k === 'pixelate') setIncomingPixelate(v);
          else if (k === 'matrix') setIncomingMatrix(v);
          else if (k === 'rainbow') setIncomingRainbow(v);
          else if (k === 'deepFry') setIncomingDeepFry(v);
          else if (k === 'thermal') setIncomingThermal(v);
          else if (k === 'ownerTag') setIncomingOwnerTag(v);
        }
      } catch {
        // ignore
      }
    };
    dc.onclose = () => {
      if (dcRef.current === dc) dcRef.current = null;
    };
  };

  const drainIce = async () => {
    const pc = pcRef.current;
    while (pendingIceRef.current.length && pc && pc.remoteDescription) {
      const c = pendingIceRef.current.shift();
      if (!c) continue;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(c));
      } catch {
        // ignore
      }
    }
  };

  const setupPeer = async (role: 'caller' | 'callee') => {
    if (dcRef.current) {
      dcRef.current.close();
      dcRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    pendingIceRef.current = [];
    if (typeof RTCPeerConnection === 'undefined') {
      appendLog('status', undefined, 'Video is unavailable in this browser. Text chat is ready.');
      return;
    }

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        {
          urls: [
            'turn:openrelay.metered.ca:80',
            'turn:openrelay.metered.ca:443',
            'turn:openrelay.metered.ca:443?transport=tcp',
          ],
          username: 'openrelayproject',
          credential: 'openrelayproject',
        },
      ],
    });
    pcRef.current = pc;

    if (role === 'caller') {
      const dc = pc.createDataChannel('kiwi-ctrl');
      wireDataChannel(dc);
    }
    pc.ondatachannel = (ev) => {
      wireDataChannel(ev.channel);
    };

    const localStream = localStreamRef.current;
    const tracks = localStream ? localStream.getTracks() : [];
    if (localStream) {
      tracks.forEach((t) => pc.addTrack(t, localStream));
    }
    for (const kind of ['audio', 'video'] as const) {
      if (!tracks.some((track) => track.kind === kind)) {
        pc.addTransceiver(kind, { direction: 'recvonly' });
      }
    }

    pc.ontrack = (e) => {
      if (!remoteVideoRef.current) return;
      const stream = e.streams[0] || new MediaStream([e.track]);
      remoteVideoRef.current.srcObject = stream;
      setRemoteHasVideo(true);
      setWaiting(false);
      remoteVideoRef.current.play().catch(() => {});
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) wsSend({ type: 'ice', candidate: e.candidate });
    };

    pc.onconnectionstatechange = () => {
      if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')) {
        appendLog('status', undefined, 'Connection issue. Try a new chat.');
      }
    };
  };

  const resetIncomingPeerState = () => {
    setIncomingRickroll(false);
    setIncomingFortnite(false);
    setIncomingOverlay({ kind: null, start: 0, until: 0, photoIdx: 0 });
    setIncomingCamOff(false);
    setIncomingMute(false);
    setIncomingFlip(false);
    setIncomingMirror(false);
    setIncomingPixelate(false);
    setIncomingMatrix(false);
    setIncomingRainbow(false);
    setIncomingDeepFry(false);
    setIncomingThermal(false);
    setIncomingOwnerTag(false);
  };

  const handleServerMessage = async (msg: Record<string, unknown>) => {
    switch (msg.type) {
      case 'waiting':
        setStrangerOwner(false);
        setStrangerFlipped(false);
        resetIncomingPeerState();
        setWaiting(true);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        setRemoteHasVideo(false);
        appendLog('status', undefined, 'Looking for someone you can chat with...');
        break;

      case 'matched': {
        setStrangerOwner(false);
        setStrangerFlipped(false);
        resetIncomingPeerState();
        const role = msg.role as 'caller' | 'callee';
        setConnected(true);
        setWaiting(false);
        resetLogTo('status', "You're now chatting with a random stranger. Say hi!");
        chatInputRef.current?.focus();
        await setupPeer(role);
        if (role === 'caller' && pcRef.current) {
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          wsSend({ type: 'offer', sdp: pcRef.current.localDescription });
        }
        break;
      }

      case 'offer':
        if (!pcRef.current || !msg.sdp) break;
        await pcRef.current.setRemoteDescription(
          new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit)
        );
        await drainIce();
        {
          const answer = await pcRef.current.createAnswer();
          await pcRef.current.setLocalDescription(answer);
          wsSend({ type: 'answer', sdp: pcRef.current.localDescription });
        }
        break;

      case 'answer':
        if (pcRef.current && pcRef.current.signalingState !== 'stable' && msg.sdp) {
          await pcRef.current.setRemoteDescription(
            new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit)
          );
          await drainIce();
        }
        break;

      case 'ice':
        if (!msg.candidate) break;
        if (pcRef.current && pcRef.current.remoteDescription) {
          try {
            await pcRef.current.addIceCandidate(
              new RTCIceCandidate(msg.candidate as RTCIceCandidateInit)
            );
          } catch {
            // ignore
          }
        } else {
          pendingIceRef.current.push(msg.candidate as RTCIceCandidateInit);
        }
        break;

      case 'chat':
        if (typeof msg.text === 'string') {
          if (msg.owner) appendLog('owner', 'Kiwi Owner', msg.text);
          else appendLog('stranger', 'Stranger', msg.text);
        }
        break;

      case 'jumpscare':
        if (msg.kind === 'ghost' || msg.kind === 'virus') {
          triggerActualOwnerScare(msg.kind, typeof msg.photo === 'number' ? msg.photo : undefined);
        }
        break;

      case 'their_effect':
        if (typeof msg.kind === 'string') {
          const kind = msg.kind as SoundEffectKind;
          if (kind === 'ghost' || kind === 'virus') {
            triggerActualOwnerScare(kind);
          } else if (EFFECT_DURATIONS[kind]) {
            const now = Date.now();
            setIncomingOverlay({
              kind,
              start: now,
              until: now + EFFECT_DURATIONS[kind],
              photoIdx: Math.floor(Math.random() * 2),
            });
            playSoundOnce(kind);
          }
        }
        break;

      case 'their_rickroll':
        setIncomingRickroll(Boolean(msg.on));
        break;

      case 'their_fortnite':
        setIncomingFortnite(Boolean(msg.on));
        break;

      case 'their_funny':
        setIncomingFunny(Boolean(msg.on));
        break;

      case 'their_lagging':
        setIncomingLagging(Boolean(msg.on));
        break;

      case 'their_toggle':
        if (typeof msg.key === 'string') {
          const k = msg.key;
          const v = Boolean(msg.value);
          if (k === 'camOff') setIncomingCamOff(v);
          else if (k === 'mute') setIncomingMute(v);
          else if (k === 'flip') setIncomingFlip(v);
          else if (k === 'mirror') setIncomingMirror(v);
          else if (k === 'pixelate') setIncomingPixelate(v);
          else if (k === 'matrix') setIncomingMatrix(v);
          else if (k === 'rainbow') setIncomingRainbow(v);
          else if (k === 'deepFry') setIncomingDeepFry(v);
          else if (k === 'thermal') setIncomingThermal(v);
          else if (k === 'ownerTag') setIncomingOwnerTag(v);
        }
        break;

      case 'stranger_flip':
        setStrangerFlipped(Boolean(msg.on) && connectedRef.current);
        break;

      case 'owner_tag':
        setStrangerOwner(Boolean(msg.on) && connectedRef.current);
        break;

      case 'owner_ok':
        setIsOwner(true);
        if (typeof msg.token === 'string') storeSet(OWNER_KEY, msg.token);
        if (typeof msg.tag === 'boolean') {
          setOwnerTag(msg.tag);
          storeSet(TAG_KEY, msg.tag ? '1' : '0');
        }
        break;

      case 'owner_denied': {
        const currentToken = storeGet(OWNER_KEY) || '';
        if (currentToken.startsWith('mock-token-') || currentToken.startsWith('local-')) {
          break;
        }
        if (msg.silent) {
          storeSet(OWNER_KEY, null);
          setIsOwner(false);
          break;
        }
        appendLog(
          'status',
          undefined,
          typeof msg.reason === 'string' ? msg.reason : 'Owner sign-in failed.'
        );
        break;
      }

      case 'owner_tag_set': {
        const nextTag = Boolean(msg.on);
        setOwnerTag(nextTag);
        storeSet(TAG_KEY, nextTag ? '1' : '0');
        break;
      }

      case 'stranger_disconnected':
        setStrangerOwner(false);
        setStrangerFlipped(false);
        resetIncomingPeerState();
        appendLog('status', undefined, 'Stranger has disconnected.');
        setConnected(false);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
        setRemoteHasVideo(false);
        setWaiting(false);
        if (dcRef.current) {
          dcRef.current.close();
          dcRef.current = null;
        }
        if (pcRef.current) {
          pcRef.current.close();
          pcRef.current = null;
        }
        startedRef.current = false;
        setStarted(false);
        break;
    }
  };

  const connectWs = () => {
    if (wsRef.current && wsRef.current.readyState <= 1) {
      wsRef.current.close();
    }
    const sock = new WebSocket(getWsUrl());
    wsRef.current = sock;

    sock.onopen = () => {
      const token = storeGet(OWNER_KEY);
      if (token) {
        sock.send(
          JSON.stringify({
            type: 'owner_auth',
            token,
            tag: ownerTagRef.current,
          })
        );
      }
      if (pendingOwnerLoginRef.current) {
        sock.send(
          JSON.stringify({ type: 'owner_login', password: pendingOwnerLoginRef.current })
        );
        pendingOwnerLoginRef.current = '';
      }
      sock.send(JSON.stringify({ type: 'join', cid: getChatId() }));
    };

    sock.onerror = () => {
      if (sock === wsRef.current && startedRef.current && !connectedRef.current) {
        appendLog('status', undefined, 'Unable to reach chat server. Try clicking Start again.');
      }
    };

    sock.onclose = () => {
      if (sock === wsRef.current) {
        setStrangerOwner(false);
        setStrangerFlipped(false);
        resetIncomingPeerState();
        if (connectedRef.current) {
          appendLog('status', undefined, 'Connection lost.');
        }
        setConnected(false);
        startedRef.current = false;
        setStarted(false);
        setWaiting(false);
      }
    };

    let chain = Promise.resolve();
    sock.onmessage = (ev) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      chain = chain
        .then(() => {
          if (sock === wsRef.current) return handleServerMessage(msg);
          return undefined;
        })
        .catch(() => {});
    };
  };

  const initPipelineWithStream = (rawStream: MediaStream | null) => {
    if (pipelineRef.current) {
      pipelineRef.current.dispose();
      pipelineRef.current = null;
    }
    rawStreamRef.current = rawStream;
    const pipe = new OwnerMediaPipeline();
    syncPipelineEffects(pipe);
    const outgoing = pipe.init(rawStream, ownerMuteRef.current);
    if (myRickrollRef.current) {
      pipe.setRickroll(true);
    } else if (myFortniteRef.current) {
      pipe.setFortnite(true);
    } else if (myFunnyRef.current) {
      pipe.setFunny(true);
    } else if (myLaggingRef.current) {
      pipe.setLagging(true);
    }
    pipelineRef.current = pipe;
    localStreamRef.current = outgoing;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = outgoing;
      localVideoRef.current.play().catch(() => {});
    }
    setLocalHasVideo(true);
  };

  const getMedia = async (attempt: number): Promise<boolean> => {
    if (gamesOnly || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      initPipelineWithStream(null);
      return true;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (!startedRef.current || attempt !== startAttemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }
      initPipelineWithStream(stream);
      return true;
    } catch {
      try {
        const audioStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        if (!startedRef.current || attempt !== startAttemptRef.current) {
          audioStream.getTracks().forEach((track) => track.stop());
          return false;
        }
        initPipelineWithStream(audioStream);
        return true;
      } catch {
        initPipelineWithStream(null);
        return true;
      }
    }
  };

  const doStart = async () => {
    if (!modeReady) return;
    preloadScares();
    if (window.parent !== window) {
      try {
        window.parent.postMessage({ type: 'kiwi-omegle-preload' }, '*');
      } catch {
        // ignore
      }
    }
    const attempt = ++startAttemptRef.current;
    startedRef.current = true;
    setStarted(true);
    setWaiting(false);
    resetLogTo('status', 'Starting...');

    if (!pipelineRef.current || !rawStreamRef.current) {
      const ok = await getMedia(attempt);
      if (!ok) {
        if (attempt === startAttemptRef.current) {
          startedRef.current = false;
          setStarted(false);
        }
        return;
      }
    }
    if (!startedRef.current || attempt !== startAttemptRef.current) return;
    connectWs();
  };

  const doStop = () => {
    ++startAttemptRef.current;
    setStrangerOwner(false);
    setStrangerFlipped(false);
    setTheirRickroll(false);
    setMyRickroll(false);
    resetIncomingPeerState();
    if (dcRef.current) {
      dcRef.current.close();
      dcRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (wsRef.current) {
      wsSend({ type: 'stop' });
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pipelineRef.current) {
      pipelineRef.current.dispose();
      pipelineRef.current = null;
    }
    if (rawStreamRef.current) {
      rawStreamRef.current.getTracks().forEach((t) => t.stop());
      rawStreamRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setLocalHasVideo(false);
    setRemoteHasVideo(false);
    setWaiting(false);
    setConnected(false);
    startedRef.current = false;
    setStarted(false);
    resetLogTo('status', 'Click the Start button to begin chatting.');
  };

  const ownerSignOut = () => {
    wsSend({ type: 'owner_logout' });
    storeSet(OWNER_KEY, null);
    setIsOwner(false);
    setOwnerTag(false);
    setOwnerCam(true);
    setOwnerMute(false);
    setOwnerFlip(false);
    setOwnerMirror(true);
    setOwnerPixelate(false);
    setOwnerMatrix(false);
    setOwnerRainbow(false);
    setOwnerDeepFry(false);
    setOwnerThermal(false);
    setMyRickroll(false);
    setMyFortnite(false);
    setMyFunny(false);
    setMyLagging(false);
    if (pipelineRef.current) {
      pipelineRef.current.setRickroll(false);
      pipelineRef.current.setFortnite(false);
      pipelineRef.current.setFunny(false);
      pipelineRef.current.setLagging(false);
    }
    appendLog('status', undefined, 'Owner tools signed out.');
  };

  const sendMsg = () => {
    const text = inputText.trim();
    if (/^\/(4k|boom|bozo)$/i.test(text)) {
      setInputText('');
      triggerMyStreamEffect('boom');
      appendLog('status', undefined, 'Triggered Caught in 4K!');
      return;
    }
    if (/^\/siren$/i.test(text)) {
      setInputText('');
      triggerMyStreamEffect('siren');
      appendLog('status', undefined, 'Triggered Police Raid!');
      return;
    }
    if (/^\/rickroll$/i.test(text)) {
      setInputText('');
      toggleMyRickroll();
      appendLog('status', undefined, myRickroll ? 'Stopped Rickroll!' : 'Playing Real Rickroll!');
      return;
    }
    if (/^\/fortnite$/i.test(text)) {
      setInputText('');
      toggleMyFortnite();
      appendLog('status', undefined, myFortnite ? 'Stopped Fortnite Video!' : 'Playing Fortnite Video!');
      return;
    }
    if (/^\/funny$/i.test(text)) {
      setInputText('');
      toggleMyFunny();
      appendLog('status', undefined, myFunny ? 'Stopped Funny Video!' : 'Playing Funny Video!');
      return;
    }
    if (/^\/lagging$/i.test(text)) {
      setInputText('');
      toggleMyLagging();
      appendLog('status', undefined, myLagging ? 'Stopped Lagging Video!' : 'Playing Lagging Video!');
      return;
    }
    if (/^\/alien$/i.test(text)) {
      setInputText('');
      triggerMyStreamEffect('alien');
      appendLog('status', undefined, 'Triggered Alien Abduction!');
      return;
    }

    const command = /^\/owner(?:\s+(.*))?$/i.exec(text);
    if (command) {
      setInputText('');
      const arg = (command[1] || '').trim();
      if (!arg) {
        setIsOwner(true);
        storeSet(OWNER_KEY, 'local-owner-token');
        appendLog('status', undefined, 'Owner tools unlocked!');
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsSend({ type: 'owner_login', password: 'any' });
        }
        return;
      }
      if (/^(off|logout|signout)$/i.test(arg)) {
        ownerSignOut();
        return;
      }
      setIsOwner(true);
      storeSet(OWNER_KEY, 'local-owner-token');
      appendLog('status', undefined, 'Owner tools unlocked!');
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsSend({ type: 'owner_login', password: arg });
      } else {
        pendingOwnerLoginRef.current = arg;
      }
      return;
    }

    if (!text) return;
    if (!connected) {
      setInputText('');
      appendLog('status', undefined, 'No one is connected yet — your message was not sent.');
      return;
    }

    wsSend({ type: 'chat', text });
    if (isOwner && ownerTag) {
      appendLog('owner', 'Kiwi Owner', text);
    } else {
      appendLog('you', 'You', text);
    }
    setInputText('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && startedRef.current) {
        doStop();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (dcRef.current) dcRef.current.close();
      if (wsRef.current) wsRef.current.close();
      if (pcRef.current) pcRef.current.close();
      if (pipelineRef.current) pipelineRef.current.dispose();
      if (theirAudioCtxRef.current) {
        theirAudioCtxRef.current.close().catch(() => {});
      }
      if (rawStreamRef.current) {
        rawStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeTheme = TAG_THEMES.find((t) => t.color === tagColor) || TAG_THEMES[0];

  const effectiveCamOff = theirCamOff || incomingCamOff;
  const effectiveMute = theirMute || incomingMute;
  const effectiveFlip = theirFlip || incomingFlip;
  const effectiveMirror = theirMirror || incomingMirror;
  const effectivePixelate = theirPixelate || incomingPixelate;
  const effectiveMatrix = theirMatrix || incomingMatrix;
  const effectiveRainbow = theirRainbow || incomingRainbow;
  const effectiveDeepFry = theirDeepFry || incomingDeepFry;
  const effectiveThermal = theirThermal || incomingThermal;
  const effectiveOwnerTag = strangerOwner || incomingOwnerTag;
  const effectiveRickroll = theirRickroll || incomingRickroll;
  const effectiveFortnite = theirFortnite || incomingFortnite;
  const effectiveFunny = theirFunny || incomingFunny;
  const effectiveLagging = theirLagging || incomingLagging;

  const remoteFilters: string[] = [];
  if (effectiveMatrix) remoteFilters.push('sepia(100%) hue-rotate(70deg) saturate(420%) contrast(135%)');
  if (effectiveDeepFry) remoteFilters.push('contrast(280%) saturate(440%) brightness(118%)');
  if (effectiveThermal) remoteFilters.push('invert(100%) hue-rotate(180deg) saturate(380%) contrast(160%)');

  const remoteTransforms: string[] = [];
  if (strangerFlipped !== effectiveMirror) remoteTransforms.push('scaleX(-1)');
  if (effectiveFlip) remoteTransforms.push('rotate(180deg)');

  const remoteVideoStyle: React.CSSProperties = {
    opacity: effectiveCamOff || effectivePixelate ? 0 : 1,
    filter: effectiveRainbow ? undefined : remoteFilters.join(' ') || undefined,
    animation: effectiveRainbow ? 'remote-rainbow 1.8s linear infinite' : undefined,
    transform: remoteTransforms.join(' ') || undefined,
  };

  const showStrangerCanvas = effectivePixelate || effectiveMatrix || theirOverlay.kind !== null;

  const toggleTheirControl = (
    key: 'camOff' | 'mute' | 'flip' | 'mirror' | 'pixelate' | 'matrix' | 'rainbow' | 'deepFry' | 'thermal',
    current: boolean,
    setter: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    const next = !current;
    setter(next);
    dcSend({ type: 'their_toggle', key, value: next });
    wsSend({ type: 'their_toggle', key, value: next });
  };

  return (
    <div id="omegle-app">
      <div id="header">
        <div id="logo">
          <img className="icon" src="/images/omegle-icon.png" alt="" />
          <img className="wordmark" src="/images/omegle-wordmark.png" alt="omegle" />
        </div>
        <span id="kiwi-corner" className={!modeReady || gamesOnly ? 'hidden' : ''}>
          <img src={activeTheme.cornerImg} alt="kiwi" />
        </span>
      </div>

      <div id="body">
        <div id="vid-col">
          <div className="vid-half" id="stranger-half">
            <div className={`spin${waiting ? '' : ' hidden'}`} id="strangerSpin" />
            {effectiveCamOff && <div className="cam-off-msg">Stranger camera hidden</div>}
            <video
              ref={remoteVideoRef}
              id="remoteVideo"
              autoPlay
              playsInline
              style={remoteVideoStyle}
              className={remoteHasVideo && !effectiveCamOff ? '' : 'hidden'}
            />
            {showStrangerCanvas && (
              <canvas
                ref={strangerCanvasRef}
                className="stranger-canvas-overlay"
              />
            )}
            {effectiveLagging ? (
              <video
                className="stranger-rickroll-video"
                src={LAGGING_VIDEO_URL}
                autoPlay
                loop
                playsInline
                ref={(el) => {
                  if (el) {
                    el.muted = effectiveMute;
                    el.volume = 0.85;
                  }
                }}
              />
            ) : effectiveFunny ? (
              <video
                className="stranger-rickroll-video"
                src={FUNNY_VIDEO_URL}
                autoPlay
                loop
                playsInline
                ref={(el) => {
                  if (el) {
                    el.muted = effectiveMute;
                    el.volume = 0.85;
                  }
                }}
              />
            ) : effectiveFortnite ? (
              <video
                className="stranger-rickroll-video"
                src={FORTNITE_VIDEO_URL}
                autoPlay
                loop
                playsInline
                ref={(el) => {
                  if (el) {
                    el.muted = effectiveMute;
                    el.volume = 0.85;
                  }
                }}
              />
            ) : effectiveRickroll ? (
              <video
                className="stranger-rickroll-video"
                src={RICKROLL_VIDEO_URL}
                autoPlay
                loop
                playsInline
                ref={(el) => {
                  if (el) {
                    el.muted = effectiveMute;
                    el.volume = 0.85;
                  }
                }}
              />
            ) : null}
            <div id="ownerFlag" className={effectiveOwnerTag ? '' : 'hidden'}>
              <img
                ref={ownerFlagImgRef}
                className="kiwi-tag-logo"
                src={activeTheme.img}
                alt=""
              />
              owner
            </div>
          </div>

          <div className="vid-half" id="local-half">
            <div className={`cam-off-msg${localHasVideo ? ' hidden' : ''}`} id="camOff">
              {ownerCam ? 'Camera off' : 'Camera paused by owner'}
            </div>
            <video
              ref={localVideoRef}
              id="localVideo"
              autoPlay
              playsInline
              muted
              className={localHasVideo ? '' : 'hidden'}
            />
          </div>
        </div>

        <div id="chat-col">
          <div id="chat-log" ref={chatLogRef}>
            {messages.map((m) => {
              if (m.cls === 'owner') {
                return (
                  <div key={m.id} className="cl owner">
                    <span className="owner-badge">
                      <img className="kiwi-tag-logo" alt="" src={activeTheme.img} />
                      owner
                    </span>
                    <span className="who">Kiwi Owner: </span>
                    {m.text}
                  </div>
                );
              }
              if (m.who) {
                return (
                  <div key={m.id} className={`cl ${m.cls}`}>
                    <span className="who">{m.who}: </span>
                    {m.text}
                  </div>
                );
              }
              return (
                <div key={m.id} className={`cl ${m.cls}`}>
                  {m.text}
                </div>
              );
            })}
          </div>

          <div
            id="owner-bar"
            className={isOwner ? '' : 'hidden'}
            role="toolbar"
            aria-label="Owner tools"
          >
            <div className="ob-section">
              <div className="ob-row">
                <span className="ob-title actual">Actual Owner Tools:</span>
                <button
                  type="button"
                  onClick={() => {
                    triggerActualOwnerScare('ghost');
                    dcSend({ type: 'their_effect', kind: 'ghost' });
                    wsSend({ type: 'jumpscare', kind: 'ghost' });
                  }}
                >
                  jumpscare
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerActualOwnerScare('virus');
                    dcSend({ type: 'their_effect', kind: 'virus' });
                    wsSend({ type: 'jumpscare', kind: 'virus' });
                  }}
                >
                  fake virus
                </button>
                <button
                  type="button"
                  aria-pressed={ownerTag}
                  onClick={() => {
                    const next = !ownerTag;
                    setOwnerTag(next);
                    storeSet(TAG_KEY, next ? '1' : '0');
                    wsSend({ type: 'owner_tag', on: next });
                  }}
                >
                  owner tag: {ownerTag ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerCam}
                  onClick={() => setOwnerCam((prev) => !prev)}
                >
                  camera: {ownerCam ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerFlip}
                  onClick={() => {
                    const next = !ownerFlip;
                    setOwnerFlip(next);
                    wsSend({ type: 'owner_flip', on: next });
                  }}
                >
                  invert: {ownerFlip ? 'on' : 'off'}
                </button>
                <button type="button" onClick={ownerSignOut}>
                  sign out
                </button>
                <span className="ob-swatches" title="Kiwi Owner Tag Theme">
                  {TAG_THEMES.map((t) => (
                    <button
                      key={t.name}
                      type="button"
                      className="ob-swatch"
                      aria-label={`Tag color ${t.name}`}
                      aria-pressed={tagColor === t.color}
                      style={{ backgroundColor: t.color }}
                      onClick={() => applyTagTheme(t.color)}
                    />
                  ))}
                </span>
              </div>
            </div>

            <div className="ob-section">
              <div className="ob-row">
                <span className="ob-title mine">My Stream (Your Camera):</span>
                <button
                  type="button"
                  aria-pressed={myRickroll}
                  onClick={toggleMyRickroll}
                >
                  real rickroll: {myRickroll ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={myFortnite}
                  onClick={toggleMyFortnite}
                >
                  fortnite video: {myFortnite ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={myFunny}
                  onClick={toggleMyFunny}
                >
                  funny video: {myFunny ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={myLagging}
                  onClick={toggleMyLagging}
                >
                  lagging video: {myLagging ? 'on' : 'off'}
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('ghost')}>
                  jumpscare
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('virus')}>
                  fake virus
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('boom')}>
                  caught in 4k
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('siren')}>
                  police raid
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('alien')}>
                  alien abduction
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('brainrot')}>
                  airhorn 67
                </button>
                <button type="button" onClick={() => triggerMyStreamEffect('flashbang')}>
                  flashbang
                </button>
              </div>
              <div className="ob-row">
                <button
                  type="button"
                  aria-pressed={ownerMute}
                  onClick={() => setOwnerMute((prev) => !prev)}
                >
                  my mic: {ownerMute ? 'muted' : 'active'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerMirror}
                  onClick={() => setOwnerMirror((prev) => !prev)}
                >
                  mirror: {ownerMirror ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerPixelate}
                  onClick={() => setOwnerPixelate((prev) => !prev)}
                >
                  pixelate: {ownerPixelate ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerMatrix}
                  onClick={() => setOwnerMatrix((prev) => !prev)}
                >
                  matrix crt: {ownerMatrix ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerRainbow}
                  onClick={() => setOwnerRainbow((prev) => !prev)}
                >
                  rainbow: {ownerRainbow ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerDeepFry}
                  onClick={() => setOwnerDeepFry((prev) => !prev)}
                >
                  deep fry: {ownerDeepFry ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  aria-pressed={ownerThermal}
                  onClick={() => setOwnerThermal((prev) => !prev)}
                >
                  thermal: {ownerThermal ? 'on' : 'off'}
                </button>
              </div>
            </div>

            <div className="ob-section">
              <div className="ob-row">
                <span className="ob-title theirs">Their Screen (Stranger's Camera):</span>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirRickroll}
                  onClick={toggleTheirRickroll}
                >
                  real rickroll: {theirRickroll ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirFortnite}
                  onClick={toggleTheirFortnite}
                >
                  fortnite video: {theirFortnite ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirFunny}
                  onClick={toggleTheirFunny}
                >
                  funny video: {theirFunny ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirLagging}
                  onClick={toggleTheirLagging}
                >
                  lagging video: {theirLagging ? 'on' : 'off'}
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('ghost')}>
                  jumpscare
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('virus')}>
                  fake virus
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('boom')}>
                  caught in 4k
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('siren')}>
                  police raid
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('alien')}>
                  alien abduction
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('brainrot')}>
                  airhorn 67
                </button>
                <button type="button" onClick={() => triggerTheirScreenEffect('flashbang')}>
                  flashbang
                </button>
              </div>
              <div className="ob-row">
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirCamOff}
                  onClick={() => toggleTheirControl('camOff', theirCamOff, setTheirCamOff)}
                >
                  their cam: {theirCamOff ? 'hidden' : 'on'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirMute}
                  onClick={() => toggleTheirControl('mute', theirMute, setTheirMute)}
                >
                  their mic: {theirMute ? 'muted' : 'active'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirFlip}
                  onClick={() => toggleTheirControl('flip', theirFlip, setTheirFlip)}
                >
                  flip 180°: {theirFlip ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirMirror}
                  onClick={() => toggleTheirControl('mirror', theirMirror, setTheirMirror)}
                >
                  mirror: {theirMirror ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirPixelate}
                  onClick={() => toggleTheirControl('pixelate', theirPixelate, setTheirPixelate)}
                >
                  pixelate: {theirPixelate ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirMatrix}
                  onClick={() => toggleTheirControl('matrix', theirMatrix, setTheirMatrix)}
                >
                  matrix crt: {theirMatrix ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirRainbow}
                  onClick={() => toggleTheirControl('rainbow', theirRainbow, setTheirRainbow)}
                >
                  rainbow: {theirRainbow ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirDeepFry}
                  onClick={() => toggleTheirControl('deepFry', theirDeepFry, setTheirDeepFry)}
                >
                  deep fry: {theirDeepFry ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={theirThermal}
                  onClick={() => toggleTheirControl('thermal', theirThermal, setTheirThermal)}
                >
                  thermal: {theirThermal ? 'on' : 'off'}
                </button>
                <button
                  type="button"
                  className="their-btn"
                  aria-pressed={strangerOwner}
                  onClick={() => {
                    const next = !strangerOwner;
                    setStrangerOwner(next);
                    dcSend({ type: 'their_toggle', key: 'ownerTag', value: next });
                    wsSend({ type: 'their_toggle', key: 'ownerTag', value: next });
                  }}
                >
                  owner tag: {strangerOwner ? 'on' : 'off'}
                </button>
              </div>
            </div>
          </div>

          <div id="bar">
            <button
              id="action-btn"
              type="button"
              disabled={!modeReady}
              onClick={() => (started ? doStop() : doStart())}
            >
              {started ? (
                <>
                  Stop
                  <br />
                  <span id="esc-label">Esc</span>
                </>
              ) : (
                <>
                  Start
                  <br />
                  <span id="esc-label">new chat</span>
                </>
              )}
            </button>
            <textarea
              ref={chatInputRef}
              id="chat-input"
              placeholder="Type /owner to unlock owner tools, /rickroll, /4k, or type here to chat"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMsg();
                }
              }}
            />
            <button id="send-btn" type="button" onClick={sendMsg}>
              Send
            </button>
          </div>
        </div>
      </div>

      <div ref={scareBoxRef} id="scare" className={scareActive ? '' : 'hidden'} aria-hidden="true">
        <img ref={scareImgRef} alt="" />
      </div>



      {incomingOverlay.kind !== null && (
        <canvas ref={incomingCanvasRef} id="incoming-prank-canvas" />
      )}
    </div>
  );
}
