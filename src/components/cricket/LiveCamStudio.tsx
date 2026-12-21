import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from '../ExportModal';
import { InspectorPanel } from '../InspectorPanel';
import { MediaBin } from '../MediaBin';
import { ProgramMonitor } from '../ProgramMonitor';
import { TimelinePanel } from '../TimelinePanel';
import {
  AudioMixerState,
  BallArc,
  ColorGradeState,
  LowerThirdState,
  LutPreset,
  MarkerType,
  MediaAsset,
  ScoreboardState,
  StingerType,
  TimelineClip,
  TimelineMarker,
  WorkspaceTab,
} from '../../types/studio';
import { renderBroadcastFrame } from '../../utils/canvasRenderer';
import { audioEngine } from '../../utils/cricketAudio';

const PITCH_CAM_URL = '/src/assets/images/cricket_pitch_broadcast_1797437812795.jpg';
const AERIAL_CAM_URL = '/src/assets/images/cricket_stadium_aerial_1797437811076.jpg';

const INITIAL_ASSETS: MediaAsset[] = [
  {
    id: 'asset-pitch-cam',
    name: 'Bowler Arm Delivery',
    cameraLabel: 'CAM 1 · PITCH',
    sourceType: 'builtin',
    duration: 8,
    imageUrl: PITCH_CAM_URL,
    zoomMode: 'pitch',
  },
  {
    id: 'asset-cover-cam',
    name: 'Batsman Crease Zoom',
    cameraLabel: 'CAM 2 · CREASE',
    sourceType: 'builtin',
    duration: 6,
    imageUrl: PITCH_CAM_URL,
    zoomMode: 'cover',
  },
  {
    id: 'asset-aerial-cam',
    name: 'Floodlight Stadium Wide',
    cameraLabel: 'CAM 3 · AERIAL',
    sourceType: 'builtin',
    duration: 6,
    imageUrl: AERIAL_CAM_URL,
    zoomMode: 'aerial',
  },
];

const INITIAL_CLIPS: TimelineClip[] = [
  {
    id: 'clip-1',
    assetId: 'asset-pitch-cam',
    name: 'Bowler Arm Delivery',
    cameraLabel: 'CAM 1 · PITCH',
    sourceType: 'builtin',
    sourceDuration: 8,
    trimStart: 0,
    trimEnd: 8,
    speed: 1,
    transitionIn: 'cut',
    volume: 1,
    imageUrl: PITCH_CAM_URL,
    zoomMode: 'pitch',
  },
  {
    id: 'clip-2',
    assetId: 'asset-cover-cam',
    name: 'Batsman Crease Zoom',
    cameraLabel: 'CAM 2 · CREASE',
    sourceType: 'builtin',
    sourceDuration: 6,
    trimStart: 0,
    trimEnd: 6,
    speed: 0.5,
    transitionIn: 'cut',
    volume: 1,
    imageUrl: PITCH_CAM_URL,
    zoomMode: 'cover',
  },
  {
    id: 'clip-3',
    assetId: 'asset-aerial-cam',
    name: 'Floodlight Stadium Wide',
    cameraLabel: 'CAM 3 · AERIAL',
    sourceType: 'builtin',
    sourceDuration: 6,
    trimStart: 0,
    trimEnd: 6,
    speed: 1,
    transitionIn: 'cut',
    volume: 1,
    imageUrl: AERIAL_CAM_URL,
    zoomMode: 'aerial',
  },
];

const INITIAL_MARKERS: TimelineMarker[] = [
  { id: 'm-1', time: 4.5, type: 'FOUR', label: 'Cover Drive 4' },
  { id: 'm-2', time: 13.0, type: 'REPLAY', label: '0.5x Crease Replay' },
  { id: 'm-3', time: 21.5, type: 'SIX', label: 'Lofted Maximum' },
];

const INITIAL_COLOR_GRADE: ColorGradeState = {
  preset: 't20_floodlight',
  exposure: 103,
  contrast: 108,
  saturation: 112,
  turfBoost: 14,
  vignette: 22,
};

const INITIAL_LOWER_THIRD: LowerThirdState = {
  visible: false,
  kicker: 'LOCAL MATCH LIVE',
  title: 'LIVE BROADCAST OVERLAY',
  subtitle: 'Synced with CreaseCut Scorer',
  accentColor: '#eab308',
};

function getClipEffectiveDuration(clip: TimelineClip): number {
  return Math.max(0.5, (clip.trimEnd - clip.trimStart) / clip.speed);
}

interface LiveCamStudioProps {
  syncedScoreboard: ScoreboardState;
  onUpdateSyncedScoreboard: (patch: Partial<ScoreboardState>) => void;
  onQuickScoreBall: (outcome: '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD') => void;
  onUndoScore: () => void;
  exportModalOpen: boolean;
  onCloseExportModal: () => void;
}

export const LiveCamStudio: React.FC<LiveCamStudioProps> = ({
  syncedScoreboard,
  onUpdateSyncedScoreboard,
  onQuickScoreBall,
  onUndoScore,
  exportModalOpen,
  onCloseExportModal,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [assets, setAssets] = useState<MediaAsset[]>(INITIAL_ASSETS);
  const [clips, setClips] = useState<TimelineClip[]>(INITIAL_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(INITIAL_CLIPS[0].id);
  const [markers, setMarkers] = useState<TimelineMarker[]>(INITIAL_MARKERS);

  const [colorGrade, setColorGrade] = useState<ColorGradeState>(INITIAL_COLOR_GRADE);
  const [lowerThird, setLowerThird] = useState<LowerThirdState>(INITIAL_LOWER_THIRD);
  const [ballArcs, setBallArcs] = useState<BallArc[]>([]);
  const [arcDraftConfig, setArcDraftConfig] = useState({
    speedKmh: '144.2',
    shotType: 'IN-SWING YORKER',
    color: '#eab308',
  });
  const [drawArcMode, setDrawArcMode] = useState(false);
  const [showTrajectoryDemo, setShowTrajectoryDemo] = useState(true);

  const [audioMixer, setAudioMixer] = useState<AudioMixerState>({
    clipVolume: 0.85,
    micVolume: 1.0,
    crowdBedVolume: 0.25,
    crowdBedEnabled: false,
    micEnabled: false,
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [replayActive, setReplayActive] = useState(false);

  const [liveSourceMode, setLiveSourceMode] = useState<'none' | 'camera' | 'screen'>('none');
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [liveError, setLiveError] = useState<string | null>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isRenderingExport, setIsRenderingExport] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportResolution, setExportResolution] = useState<'720p' | '1080p'>('720p');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const liveVideoElRef = useRef<HTMLVideoElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const stingerRef = useRef<{ type: StingerType; startedAt: number; durationMs: number }>({
    type: 'NONE',
    startedAt: 0,
    durationMs: 2400,
  });
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const exportModeRef = useRef<'live' | 'timeline' | null>(null);
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;

  const totalDuration = useMemo(() => {
    const sum = clips.reduce((acc, c) => acc + getClipEffectiveDuration(c), 0);
    return Math.max(1, sum);
  }, [clips]);

  useEffect(() => {
    [PITCH_CAM_URL, AERIAL_CAM_URL].forEach((url) => {
      if (!imageCacheRef.current.has(url)) {
        const img = new Image();
        img.src = url;
        imageCacheRef.current.set(url, img);
      }
    });
  }, []);

  const resolveClipAtTime = useCallback(
    (t: number): { clip: TimelineClip | null; clipLocalTime: number } => {
      let acc = 0;
      for (const clip of clips) {
        const dur = getClipEffectiveDuration(clip);
        if (t <= acc + dur || clip === clips[clips.length - 1]) {
          const offset = Math.max(0, t - acc);
          return { clip, clipLocalTime: clip.trimStart + offset * clip.speed };
        }
        acc += dur;
      }
      return { clip: clips[0] || null, clipLocalTime: 0 };
    },
    [clips]
  );

  const { clip: activeClip } = resolveClipAtTime(currentTime);

  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    if (activeClip?.sourceType === 'video' && activeClip.videoUrl) {
      if (vid.src !== activeClip.videoUrl) {
        vid.src = activeClip.videoUrl;
        vid.load();
      }
      audioEngine.attachVideoElement(vid);
      vid.playbackRate = Math.max(0.25, Math.min(4, playbackSpeed * activeClip.speed));
      if (isPlaying && vid.paused) void vid.play().catch(() => {});
      else if (!isPlaying && !vid.paused) vid.pause();
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [activeClip, isPlaying, playbackSpeed]);

  useEffect(() => {
    audioEngine.setClipVolume(audioMixer.clipVolume);
    audioEngine.setMicVolume(audioMixer.micVolume);
    audioEngine.setCrowdBed(audioMixer.crowdBedEnabled, audioMixer.crowdBedVolume);
  }, [audioMixer]);

  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const triggerStinger = useCallback((type: StingerType) => {
    stingerRef.current = {
      type,
      startedAt: performance.now(),
      durationMs: type === 'REPLAY' ? 2000 : 2500,
    };
    if (type === 'FOUR' || type === 'SIX') {
      audioEngine.playBatCrack();
      audioEngine.playCrowdRoar('boundary');
    } else if (type === 'WICKET') {
      audioEngine.playCrowdRoar('wicket');
    } else if (type === 'REPLAY') {
      audioEngine.playReplayWhoosh();
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setIsRenderingExport(false);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      let nextTime = currentTimeRef.current;
      if (isPlaying) {
        nextTime += dt * playbackSpeed;
        if (nextTime >= totalDuration) {
          if (exportModeRef.current === 'timeline') {
            nextTime = totalDuration;
            setCurrentTime(totalDuration);
            setIsPlaying(false);
            stopRecording();
          } else {
            nextTime = 0;
            setCurrentTime(0);
          }
        } else {
          setCurrentTime(nextTime);
        }
      }

      if (exportModeRef.current === 'timeline') {
        setExportProgress(Math.min(100, (nextTime / totalDuration) * 100));
      }

      const { clip, clipLocalTime } = resolveClipAtTime(nextTime);
      const vid = videoElRef.current;
      if (vid && clip?.sourceType === 'video' && clip.videoUrl && vid.readyState >= 1) {
        if (Math.abs(vid.currentTime - clipLocalTime) > 0.35) {
          vid.currentTime = Math.min(vid.duration || clipLocalTime, clipLocalTime);
        }
      }

      let stingerProgress = 0;
      const st = stingerRef.current;
      if (st.type !== 'NONE') {
        const elapsed = now - st.startedAt;
        if (elapsed >= st.durationMs) stingerRef.current.type = 'NONE';
        else stingerProgress = elapsed / st.durationMs;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        renderBroadcastFrame({
          ctx,
          width: canvas.width,
          height: canvas.height,
          currentTime: nextTime,
          clipTime: clipLocalTime,
          activeClip: clip,
          videoEl: vid,
          liveVideoEl: liveVideoElRef.current,
          isLiveOverride: liveSourceMode !== 'none',
          imageCache: imageCacheRef.current,
          scoreboard: syncedScoreboard,
          colorGrade,
          lowerThird,
          ballArcs,
          activeStinger: { type: stingerRef.current.type, progress: stingerProgress },
          replayActive,
          playbackSpeed,
          showTrajectoryDemo,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    playbackSpeed,
    totalDuration,
    resolveClipAtTime,
    liveSourceMode,
    syncedScoreboard,
    colorGrade,
    lowerThird,
    ballArcs,
    replayActive,
    showTrajectoryDemo,
    stopRecording,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording || isRenderingExport) return;
    canvas.width = exportResolution === '1080p' ? 1920 : 1280;
    canvas.height = exportResolution === '1080p' ? 1080 : 720;
  }, [exportResolution, isRecording, isRenderingExport]);

  const stopLiveStream = () => {
    if (liveStreamRef.current) {
      liveStreamRef.current.getTracks().forEach((t) => t.stop());
      liveStreamRef.current = null;
    }
    if (liveVideoElRef.current) liveVideoElRef.current.srcObject = null;
    setLiveSourceMode('none');
  };

  useEffect(() => {
    return () => {
      stopLiveStream();
    };
  }, []);

  const handleUploadFiles = (files: FileList) => {
    Array.from(files).forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.src = url;
      probe.onloadedmetadata = () => {
        const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 10;
        const asset: MediaAsset = {
          id: `asset-upload-${Date.now()}-${idx}`,
          name: file.name.replace(/\.[^/.]+$/, ''),
          cameraLabel: `CLIP ${assets.length + idx + 1}`,
          sourceType: 'video',
          duration: dur,
          videoUrl: url,
        };
        setAssets((prev) => [asset, ...prev]);
        handleAddClipToTimeline(asset);
      };
    });
  };

  const handleAddClipToTimeline = (asset: MediaAsset) => {
    const newClip: TimelineClip = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      assetId: asset.id,
      name: asset.name,
      cameraLabel: asset.cameraLabel,
      sourceType: asset.sourceType,
      sourceDuration: asset.duration,
      trimStart: 0,
      trimEnd: asset.duration,
      speed: 1,
      transitionIn: 'cut',
      volume: 1,
      imageUrl: asset.imageUrl,
      videoUrl: asset.videoUrl,
      zoomMode: asset.zoomMode,
    };
    setClips((prev) => [...prev, newClip]);
    setSelectedClipId(newClip.id);
  };

  const startCameraStream = async (facing: 'environment' | 'user') => {
    setLiveError(null);
    stopLiveStream();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setLiveError('Camera API unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      liveStreamRef.current = stream;
      if (liveVideoElRef.current) {
        liveVideoElRef.current.srcObject = stream;
        await liveVideoElRef.current.play().catch(() => {});
      }
      setCameraFacing(facing);
      setLiveSourceMode('camera');
    } catch {
      setLiveError('Camera permission denied or device busy.');
    }
  };

  const handleToggleLiveCamera = async () => {
    if (liveSourceMode === 'camera') stopLiveStream();
    else await startCameraStream(cameraFacing);
  };

  const handleToggleScreenCapture = async () => {
    setLiveError(null);
    if (liveSourceMode === 'screen') {
      stopLiveStream();
      return;
    }
    stopLiveStream();
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      stream.getVideoTracks()[0].onended = () => stopLiveStream();
      liveStreamRef.current = stream;
      if (liveVideoElRef.current) {
        liveVideoElRef.current.srcObject = stream;
        await liveVideoElRef.current.play();
      }
      setLiveSourceMode('screen');
    } catch {
      setLiveError('Screen capture cancelled.');
    }
  };

  const handleAddMarker = (type: MarkerType) => {
    setMarkers((prev) => [
      ...prev,
      { id: `m-${Date.now()}`, time: Number(currentTime.toFixed(2)), type, label: type },
    ]);
  };

  const startMediaRecorder = (mode: 'live' | 'timeline') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (exportedVideoUrl) {
      URL.revokeObjectURL(exportedVideoUrl);
      setExportedVideoUrl(null);
    }
    const canvasStream = canvas.captureStream(30);
    const audioStream = audioEngine.getExportAudioStream();
    const stream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...(audioStream ? audioStream.getAudioTracks() : []),
    ]);
    const mime =
      ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) =>
        MediaRecorder.isTypeSupported(m)
      ) || 'video/webm';
    recordedChunksRef.current = [];
    exportModeRef.current = mode;
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: exportResolution === '1080p' ? 6_000_000 : 3_500_000,
    });
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
    };
    rec.onstop = () => {
      setExportedVideoUrl(URL.createObjectURL(new Blob(recordedChunksRef.current, { type: mime })));
      exportModeRef.current = null;
      setIsRecording(false);
      setIsRenderingExport(false);
      setExportProgress(100);
    };
    mediaRecorderRef.current = rec;
    rec.start(250);
  };

  const handleSnapshotPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `CreaseCut_Frame_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleApplyLut = (preset: LutPreset) => {
    if (preset === 'raw') setColorGrade({ preset, exposure: 100, contrast: 100, saturation: 100, turfBoost: 0, vignette: 0 });
    else if (preset === 't20_floodlight') setColorGrade({ preset, exposure: 103, contrast: 108, saturation: 112, turfBoost: 14, vignette: 22 });
    else if (preset === 'daylight_test') setColorGrade({ preset, exposure: 106, contrast: 104, saturation: 104, turfBoost: 10, vignette: 10 });
    else setColorGrade({ preset, exposure: 104, contrast: 112, saturation: 120, turfBoost: 16, vignette: 28 });
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 h-[calc(100dvh-52px)] pb-16 lg:pb-0 overflow-hidden">
      <video ref={videoElRef} playsInline crossOrigin="anonymous" className="fixed -left-[9999px] top-0 w-px h-px opacity-0 pointer-events-none" />
      <video ref={liveVideoElRef} autoPlay playsInline muted className="fixed -left-[9999px] top-0 w-px h-px opacity-0 pointer-events-none" />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        <MediaBin
          assets={assets}
          liveSourceMode={liveSourceMode}
          cameraFacing={cameraFacing}
          liveError={liveError}
          onUploadFiles={handleUploadFiles}
          onAddClipToTimeline={handleAddClipToTimeline}
          onToggleLiveCamera={handleToggleLiveCamera}
          onSwitchCameraFacing={() => startCameraStream(cameraFacing === 'environment' ? 'user' : 'environment')}
          onToggleScreenCapture={handleToggleScreenCapture}
          onSwitchLiveToAsset={(asset) => {
            if (liveSourceMode !== 'none') stopLiveStream();
            const idx = clips.findIndex((c) => c.assetId === asset.id);
            if (idx >= 0) {
              let start = 0;
              for (let i = 0; i < idx; i++) start += getClipEffectiveDuration(clips[i]);
              setSelectedClipId(clips[idx].id);
              setCurrentTime(start);
              setIsPlaying(true);
            } else {
              handleAddClipToTimeline(asset);
            }
          }}
        />

        <ProgramMonitor
          canvasRef={canvasRef}
          isPlaying={isPlaying}
          currentTime={currentTime}
          totalDuration={totalDuration}
          playbackSpeed={playbackSpeed}
          replayActive={replayActive}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          drawArcMode={drawArcMode}
          liveSourceMode={liveSourceMode}
          activeCameraLabel={activeClip?.cameraLabel || 'CAM 1'}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSeekRelative={(delta) => setCurrentTime((t) => Math.max(0, Math.min(totalDuration, t + delta)))}
          onSpeedChange={setPlaybackSpeed}
          onTriggerInstantReplay={() => {
            setReplayActive(true);
            setPlaybackSpeed(0.5);
            setCurrentTime((t) => Math.max(0, t - 4));
            setIsPlaying(true);
            triggerStinger('REPLAY');
            window.setTimeout(() => {
              setReplayActive(false);
              setPlaybackSpeed(1);
            }, 5000);
          }}
          onSnapshotPng={handleSnapshotPng}
          onToggleRecording={() => {
            if (isRecording) stopRecording();
            else {
              setIsRecording(true);
              startMediaRecorder('live');
            }
          }}
          onToggleDrawArcMode={() => setDrawArcMode((d) => !d)}
          onAddBallArc={(sx, sy, ex, ey) => {
            setBallArcs((prev) => [
              ...prev,
              {
                id: `arc-${Date.now()}`,
                startX: sx,
                startY: sy,
                ctrlX: (sx + ex) / 2,
                ctrlY: Math.max(0.05, Math.min(sy, ey) - 0.14),
                endX: ex,
                endY: ey,
                speedKmh: arcDraftConfig.speedKmh,
                shotType: arcDraftConfig.shotType,
                label: arcDraftConfig.shotType,
                color: arcDraftConfig.color,
              },
            ]);
            setDrawArcMode(false);
          }}
        />

        <InspectorPanel
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          scoreboard={syncedScoreboard}
          onUpdateScoreboard={onUpdateSyncedScoreboard}
          onScoreBall={(outcome) => {
            onQuickScoreBall(outcome);
            if (outcome === '4') triggerStinger('FOUR');
            else if (outcome === '6') triggerStinger('SIX');
            else if (outcome === 'W') triggerStinger('WICKET');
          }}
          onUndoScore={onUndoScore}
          onNewOver={() => {}}
          colorGrade={colorGrade}
          onUpdateColorGrade={(patch) => setColorGrade((p) => ({ ...p, ...patch }))}
          onApplyLut={handleApplyLut}
          lowerThird={lowerThird}
          onUpdateLowerThird={(patch) => setLowerThird((p) => ({ ...p, ...patch }))}
          onTriggerStinger={triggerStinger}
          ballArcs={ballArcs}
          arcDraftConfig={arcDraftConfig}
          onUpdateArcDraftConfig={(patch) => setArcDraftConfig((p) => ({ ...p, ...patch }))}
          onClearBallArcs={() => setBallArcs([])}
          showTrajectoryDemo={showTrajectoryDemo}
          onToggleTrajectoryDemo={() => setShowTrajectoryDemo((v) => !v)}
          audioMixer={audioMixer}
          onUpdateAudioMixer={(patch) => setAudioMixer((p) => ({ ...p, ...patch }))}
          onToggleMic={async () => {
            const ok = await audioEngine.setMicEnabled(!audioMixer.micEnabled);
            setAudioMixer((m) => ({ ...m, micEnabled: ok }));
          }}
          onPlaySfx={(sfx) => {
            if (sfx === 'boundary') audioEngine.playCrowdRoar('boundary');
            else if (sfx === 'wicket') audioEngine.playCrowdRoar('wicket');
            else if (sfx === 'bat') audioEngine.playBatCrack();
            else audioEngine.playReplayWhoosh();
          }}
          markerCount={markers.length}
          onAutoBuildHighlights={() => {
            if (markers.length === 0) return;
            triggerStinger('REPLAY');
          }}
        />
      </div>

      <TimelinePanel
        clips={clips}
        selectedClipId={selectedClipId}
        markers={markers}
        currentTime={currentTime}
        totalDuration={totalDuration}
        scoreboardVisible={syncedScoreboard.showScorebug}
        crowdBedEnabled={audioMixer.crowdBedEnabled}
        onSelectClip={setSelectedClipId}
        onSeek={setCurrentTime}
        onSplitAtPlayhead={() => {}}
        onDuplicateSelected={() => {}}
        onMoveSelected={() => {}}
        onDeleteSelected={() => {}}
        onUpdateClipSpeed={(id, speed) =>
          setClips((prev) => prev.map((c) => (c.id === id ? { ...c, speed } : c)))
        }
        onAddMarker={handleAddMarker}
        onRemoveMarker={(id) => setMarkers((prev) => prev.filter((m) => m.id !== id))}
      />

      <ExportModal
        isOpen={exportModalOpen}
        onClose={onCloseExportModal}
        totalDuration={totalDuration}
        isRenderingExport={isRenderingExport}
        exportProgress={exportProgress}
        exportedVideoUrl={exportedVideoUrl}
        exportResolution={exportResolution}
        onChangeResolution={setExportResolution}
        onStartTimelineExport={() => {
          setIsRenderingExport(true);
          setExportProgress(0);
          setCurrentTime(0);
          setIsPlaying(true);
          startMediaRecorder('timeline');
        }}
        onCancelTimelineExport={stopRecording}
        onSnapshotPng={handleSnapshotPng}
      />
    </div>
  );
};
