import {
  BallArc,
  ColorGradeState,
  LowerThirdState,
  ScoreboardState,
  StingerType,
  TimelineClip,
} from '../types/studio';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  currentTime: number;
  clipTime: number;
  activeClip: TimelineClip | null;
  videoEl: HTMLVideoElement | null;
  liveVideoEl: HTMLVideoElement | null;
  isLiveOverride: boolean;
  imageCache: Map<string, HTMLImageElement>;
  scoreboard: ScoreboardState;
  colorGrade: ColorGradeState;
  lowerThird: LowerThirdState;
  ballArcs: BallArc[];
  activeStinger: { type: StingerType; progress: number }; // progress 0..1
  replayActive: boolean;
  playbackSpeed: number;
  showTrajectoryDemo: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  if (!srcW || !srcH) return;
  const scale = Math.max(dstW / srcW, dstH / srcH) * zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (dstW - drawW) / 2 + panX;
  const dy = (dstH - drawH) / 2 + panY;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

export function renderBroadcastFrame(params: RenderFrameParams) {
  const {
    ctx,
    width,
    height,
    currentTime,
    clipTime,
    activeClip,
    videoEl,
    liveVideoEl,
    isLiveOverride,
    imageCache,
    scoreboard,
    colorGrade,
    lowerThird,
    ballArcs,
    activeStinger,
    replayActive,
    playbackSpeed,
    showTrajectoryDemo,
  } = params;

  ctx.save();
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, width, height);

  // 1. Apply Broadcast Color Grading Filter
  const filterStr = `brightness(${colorGrade.exposure}%) contrast(${colorGrade.contrast}%) saturate(${
    colorGrade.saturation + colorGrade.turfBoost * 0.5
  }%)`;
  ctx.filter = filterStr;

  // 2. Draw Active Video / Live Camera / Builtin Broadcast Feed
  if (isLiveOverride && liveVideoEl && liveVideoEl.readyState >= 2) {
    drawCoverImage(
      ctx,
      liveVideoEl,
      liveVideoEl.videoWidth || 1280,
      liveVideoEl.videoHeight || 720,
      width,
      height
    );
  } else if (activeClip?.sourceType === 'video' && videoEl && videoEl.readyState >= 2) {
    drawCoverImage(
      ctx,
      videoEl,
      videoEl.videoWidth || 1280,
      videoEl.videoHeight || 720,
      width,
      height
    );
  } else if (activeClip?.imageUrl) {
    const img = imageCache.get(activeClip.imageUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      // Smooth broadcast camera pan & telephoto push
      const t = clipTime * 0.35;
      let zoom = 1.03 + Math.sin(t) * 0.03;
      let panX = Math.sin(t * 0.8) * (width * 0.014);
      let panY = Math.cos(t * 0.6) * (height * 0.008);

      if (activeClip.zoomMode === 'cover') {
        zoom = 1.24 + Math.sin(t * 1.1) * 0.04;
        panX = -width * 0.04 + Math.sin(t) * (width * 0.025);
        panY = -height * 0.03;
      } else if (activeClip.zoomMode === 'aerial') {
        zoom = 1.06 + (clipTime % 12) * 0.007;
        panX = Math.cos(t * 0.5) * (width * 0.018);
        panY = 0;
      }

      drawCoverImage(ctx, img, img.naturalWidth, img.naturalHeight, width, height, zoom, panX, panY);
    }
  } else {
    // Fallback crisp broadcast turf gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.6, '#143322');
    bgGrad.addColorStop(1, '#0b1912');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.filter = 'none';

  // 3. Subtle Turf Pop Tint if turfBoost > 0
  if (colorGrade.turfBoost > 0) {
    ctx.fillStyle = `rgba(16, 185, 129, ${(colorGrade.turfBoost / 100) * 0.14})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 4. Built-in Animated Delivery Ball Motion on Pitch Cam when enabled
  if (showTrajectoryDemo && activeClip?.sourceType === 'builtin' && activeClip.zoomMode === 'pitch') {
    const cycle = (currentTime % 4.0) / 4.0; // 4s delivery cycle
    if (cycle > 0.15 && cycle < 0.85) {
      const p = (cycle - 0.15) / 0.7;
      const startX = width * 0.45;
      const startY = height * 0.42;
      const bounceX = width * 0.51;
      const bounceY = height * 0.56;
      const batX = width * 0.535;
      const batY = height * 0.49;

      let bx = startX;
      let by = startY;
      let radius = 4.5;
      if (p < 0.62) {
        const q = p / 0.62;
        bx = startX + (bounceX - startX) * q;
        by = startY + (bounceY - startY) * (q * q);
        radius = 5.5 - q * 1.4;
      } else {
        const q = (p - 0.62) / 0.38;
        bx = bounceX + (batX - bounceX) * q;
        by = bounceY + (batY - bounceY) * q - Math.sin(q * Math.PI) * 14;
        radius = 4.1 - q * 0.6;
      }

      // Subtle motion trail
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by - 4);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Broadcast Vignette
  if (colorGrade.vignette > 0) {
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.28,
      width / 2,
      height / 2,
      width * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(4,7,13,${(colorGrade.vignette / 100) * 0.85})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // 6. Interactive Ball-Tracking / Shot Trajectory Arcs
  for (const arc of ballArcs) {
    const sx = arc.startX * width;
    const sy = arc.startY * height;
    const cx = arc.ctrlX * width;
    const cy = arc.ctrlY * height;
    const ex = arc.endX * width;
    const ey = arc.endY * height;

    // Glow shadow
    ctx.save();
    ctx.strokeStyle = arc.color;
    ctx.shadowColor = arc.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = Math.max(3, width * 0.003);
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pitch bounce / target ring
    ctx.fillStyle = arc.color;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(5, width * 0.005), 0, Math.PI * 2);
    ctx.fill();

    // Speed & shot telemetry tag
    if (arc.speedKmh) {
      const label = `${arc.shotType || 'DELIVERY'} · ${arc.speedKmh} km/h`;
      ctx.font = `700 ${Math.round(height * 0.022)}px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(label).width;
      const lx = Math.min(width - tw - 28, Math.max(16, cx - tw / 2));
      const ly = Math.max(24, cy - 26);
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(11, 15, 23, 0.88)';
      drawRoundedRect(ctx, lx - 10, ly - 18, tw + 20, 26, 4);
      ctx.fill();
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(label, lx, ly);
    }
    ctx.restore();
  }

  // 7. Top-Right Broadcast Status Bug (LIVE / REPLAY / CAM)
  const scaleF = width / 1280;
  if (replayActive || scoreboard.showLiveTag) {
    ctx.save();
    const boxY = 22 * scaleF;
    const camName = isLiveOverride ? 'LIVE CAM' : activeClip?.cameraLabel || 'CAM 1';
    const statusText = replayActive ? `REPLAY ${playbackSpeed}x` : 'LIVE';

    ctx.font = `700 ${Math.round(14 * scaleF)}px "Barlow Condensed", sans-serif`;
    const statusW = ctx.measureText(statusText).width + 24 * scaleF;
    const camW = ctx.measureText(camName).width + 22 * scaleF;
    const totalW = statusW + camW;
    const startX = width - totalW - 24 * scaleF;

    // Status block
    ctx.fillStyle = replayActive ? '#eab308' : '#dc2626';
    drawRoundedRect(ctx, startX, boxY, statusW, 28 * scaleF, 3 * scaleF);
    ctx.fill();

    ctx.fillStyle = replayActive ? '#090d16' : '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusText, startX + 12 * scaleF, boxY + 14.5 * scaleF);

    // Camera block
    ctx.fillStyle = 'rgba(11, 15, 23, 0.86)';
    drawRoundedRect(ctx, startX + statusW + 2 * scaleF, boxY, camW, 28 * scaleF, 3 * scaleF);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(camName, startX + statusW + 13 * scaleF, boxY + 14.5 * scaleF);
    ctx.restore();
  }

  // 8. Custom Player / Commentary Lower Third
  if (lowerThird.visible) {
    ctx.save();
    const ltW = 460 * scaleF;
    const ltH = 74 * scaleF;
    const ltX = 36 * scaleF;
    const ltY = scoreboard.showScorebug && scoreboard.position === 'bottom' ? height - 188 * scaleF : height - 110 * scaleF;

    ctx.fillStyle = 'rgba(11, 15, 23, 0.92)';
    drawRoundedRect(ctx, ltX, ltY, ltW, ltH, 4 * scaleF);
    ctx.fill();

    ctx.fillStyle = lowerThird.accentColor || '#eab308';
    ctx.fillRect(ltX, ltY, 6 * scaleF, ltH);

    ctx.font = `700 ${Math.round(12 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = lowerThird.accentColor || '#eab308';
    ctx.fillText(lowerThird.kicker.toUpperCase(), ltX + 20 * scaleF, ltY + 22 * scaleF);

    ctx.font = `800 ${Math.round(24 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(lowerThird.title, ltX + 20 * scaleF, ltY + 46 * scaleF);

    ctx.font = `500 ${Math.round(13 * scaleF)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(lowerThird.subtitle, ltX + 20 * scaleF, ltY + 64 * scaleF);
    ctx.restore();
  }

  // 9. Broadcast Scorebug Overlay
  if (scoreboard.showScorebug) {
    drawScorebug(ctx, width, height, scaleF, scoreboard);
  }

  // 10. Animated Broadcast Event Stinger (FOUR / SIX / WICKET / DRS / REPLAY)
  if (activeStinger.type !== 'NONE' && activeStinger.progress > 0 && activeStinger.progress < 1) {
    drawEventStinger(ctx, width, height, scaleF, activeStinger.type, activeStinger.progress);
  }

  ctx.restore();
}

function drawScorebug(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scaleF: number,
  sb: ScoreboardState
) {
  ctx.save();
  const totalBalls = sb.overs * 6 + sb.balls;
  const crr = totalBalls > 0 ? ((sb.runs / totalBalls) * 6).toFixed(2) : '0.00';
  const oversText = `${sb.overs}.${sb.balls}`;
  const scoreText = `${sb.runs}/${sb.wickets}`;

  if (sb.theme === 'minimal') {
    const w = 440 * scaleF;
    const h = 48 * scaleF;
    const x = 28 * scaleF;
    const y = sb.position === 'top' ? 22 * scaleF : height - h - 24 * scaleF;

    ctx.fillStyle = 'rgba(11, 15, 23, 0.92)';
    drawRoundedRect(ctx, x, y, w, h, 4 * scaleF);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Team accent block
    ctx.fillStyle = sb.battingColor;
    drawRoundedRect(ctx, x, y, 76 * scaleF, h, 4 * scaleF);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(22 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillText(sb.battingTeam, x + 16 * scaleF, y + h / 2);

    ctx.font = `800 ${Math.round(25 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#eab308';
    ctx.fillText(scoreText, x + 92 * scaleF, y + h / 2);

    ctx.font = `600 ${Math.round(14 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`OV ${oversText}`, x + 200 * scaleF, y + h / 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`CRR ${crr}`, x + 295 * scaleF, y + h / 2);
    ctx.restore();
    return;
  }

  if (sb.theme === 't20') {
    const w = 680 * scaleF;
    const h = 58 * scaleF;
    const x = 28 * scaleF;
    const y = sb.position === 'top' ? 22 * scaleF : height - h - 24 * scaleF;

    ctx.fillStyle = 'rgba(12, 18, 30, 0.94)';
    drawRoundedRect(ctx, x, y, w, h, 6 * scaleF);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Batting Team Header Block
    ctx.fillStyle = sb.battingColor;
    drawRoundedRect(ctx, x, y, 92 * scaleF, h, 6 * scaleF);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(24 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillText(`${sb.battingTeam} v ${sb.bowlingTeam}`, x + 12 * scaleF, y + 20 * scaleF);
    ctx.font = `600 ${Math.round(11 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`CRR ${crr}`, x + 12 * scaleF, y + 41 * scaleF);

    // Main Score
    ctx.font = `800 ${Math.round(30 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#eab308';
    ctx.fillText(scoreText, x + 108 * scaleF, y + 29 * scaleF);

    ctx.font = `600 ${Math.round(14 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`(${oversText})`, x + 216 * scaleF, y + 30 * scaleF);

    // Striker + Non-Striker
    ctx.font = `700 ${Math.round(14 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${sb.strikerName}*`, x + 292 * scaleF, y + 20 * scaleF);
    ctx.font = `600 ${Math.round(13 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#eab308';
    ctx.fillText(`${sb.strikerRuns}(${sb.strikerBalls})`, x + 392 * scaleF, y + 20 * scaleF);

    ctx.font = `600 ${Math.round(14 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(sb.nonStrikerName, x + 292 * scaleF, y + 40 * scaleF);
    ctx.font = `500 ${Math.round(13 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillText(`${sb.nonStrikerRuns}(${sb.nonStrikerBalls})`, x + 392 * scaleF, y + 40 * scaleF);

    // Bowler + This Over
    ctx.font = `700 ${Math.round(13 * scaleF)}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${sb.bowlerName}  ${sb.bowlerWickets}-${sb.bowlerRuns} (${sb.bowlerOvers})`, x + 480 * scaleF, y + 20 * scaleF);

    // This Over mini markers
    const ballsToShow = sb.thisOver.slice(-6);
    ballsToShow.forEach((b, idx) => {
      const bx = x + 480 * scaleF + idx * 30 * scaleF;
      const by = y + 40 * scaleF;
      ctx.fillStyle =
        b === 'W' ? '#dc2626' : b === '6' ? '#eab308' : b === '4' ? '#10b981' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(bx + 10 * scaleF, by, 10 * scaleF, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `700 ${Math.round(11 * scaleF)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = b === '6' ? '#090d16' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(b, bx + 10 * scaleF, by + 0.5 * scaleF);
      ctx.textAlign = 'left';
    });

    ctx.restore();
    return;
  }

  // Default: 'champions' full-width broadcast bar
  const barW = width - 56 * scaleF;
  const barH = 62 * scaleF;
  const barX = 28 * scaleF;
  const barY = sb.position === 'top' ? 22 * scaleF : height - barH - 22 * scaleF;

  ctx.fillStyle = 'rgba(11, 15, 23, 0.94)';
  drawRoundedRect(ctx, barX, barY, barW, barH, 4 * scaleF);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Top gold accent hairline
  ctx.fillStyle = '#eab308';
  ctx.fillRect(barX, barY, barW, 2.5 * scaleF);

  ctx.textBaseline = 'middle';

  // Team Badge Block
  ctx.fillStyle = sb.battingColor;
  ctx.fillRect(barX, barY + 2.5 * scaleF, 128 * scaleF, barH - 2.5 * scaleF);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(26 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillText(sb.battingTeam, barX + 18 * scaleF, barY + 24 * scaleF);
  ctx.font = `600 ${Math.round(12 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`vs ${sb.bowlingTeam}`, barX + 18 * scaleF, barY + 46 * scaleF);

  // Main Score Block
  ctx.fillStyle = '#eab308';
  ctx.font = `800 ${Math.round(34 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillText(scoreText, barX + 148 * scaleF, barY + 32 * scaleF);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 ${Math.round(15 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillText(`OV ${oversText}`, barX + 278 * scaleF, barY + 22 * scaleF);

  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 ${Math.round(13 * scaleF)}px "JetBrains Mono", monospace`;
  const targetStr = sb.target ? `NEED ${Math.max(0, sb.target - sb.runs)}` : `CRR ${crr}`;
  ctx.fillText(targetStr, barX + 278 * scaleF, barY + 44 * scaleF);

  // Vertical divider
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(barX + 412 * scaleF, barY + 10 * scaleF, 1, barH - 20 * scaleF);

  // Batsmen Block
  ctx.font = `700 ${Math.round(17 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${sb.strikerName} *`, barX + 432 * scaleF, barY + 22 * scaleF);
  ctx.font = `700 ${Math.round(15 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#eab308';
  ctx.fillText(`${sb.strikerRuns} (${sb.strikerBalls})`, barX + 566 * scaleF, barY + 22 * scaleF);

  ctx.font = `600 ${Math.round(16 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(sb.nonStrikerName, barX + 432 * scaleF, barY + 44 * scaleF);
  ctx.font = `500 ${Math.round(14 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillText(`${sb.nonStrikerRuns} (${sb.nonStrikerBalls})`, barX + 566 * scaleF, barY + 44 * scaleF);

  // Vertical divider 2
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fillRect(barX + 670 * scaleF, barY + 10 * scaleF, 1, barH - 20 * scaleF);

  // Bowler & This Over Block
  ctx.font = `700 ${Math.round(16 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(sb.bowlerName, barX + 690 * scaleF, barY + 22 * scaleF);
  ctx.font = `600 ${Math.round(14 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`${sb.bowlerWickets}-${sb.bowlerRuns}  (${sb.bowlerOvers})`, barX + 810 * scaleF, barY + 22 * scaleF);

  const ballsToShow = sb.thisOver.slice(-6);
  ballsToShow.forEach((b, idx) => {
    const bx = barX + 690 * scaleF + idx * 34 * scaleF;
    const by = barY + 45 * scaleF;
    ctx.fillStyle =
      b === 'W' ? '#dc2626' : b === '6' ? '#eab308' : b === '4' ? '#10b981' : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(bx + 11 * scaleF, by, 11 * scaleF, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `700 ${Math.round(12 * scaleF)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = b === '6' ? '#090d16' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(b, bx + 11 * scaleF, by + 0.5 * scaleF);
    ctx.textAlign = 'left';
  });

  // Match Title on far right
  ctx.textAlign = 'right';
  ctx.font = `700 ${Math.round(13 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(sb.matchTitle.toUpperCase(), barX + barW - 18 * scaleF, barY + 32 * scaleF);
  ctx.textAlign = 'left';

  ctx.restore();
}

function drawEventStinger(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scaleF: number,
  type: StingerType,
  progress: number
) {
  // Ease in 0..0.15, hold 0.15..0.8, ease out 0.8..1.0
  let alpha = 1;
  let slideOffset = 0;
  if (progress < 0.15) {
    const t = progress / 0.15;
    alpha = t;
    slideOffset = (1 - t) * 40 * scaleF;
  } else if (progress > 0.8) {
    const t = (progress - 0.8) / 0.2;
    alpha = 1 - t;
    slideOffset = -t * 30 * scaleF;
  }

  let headline = 'BOUNDARY FOUR!';
  let sub = 'CRACKING SHOT TO THE FENCE';
  let bg = '#10b981';
  let fg = '#090d16';

  if (type === 'SIX') {
    headline = 'MAXIMUM SIX!';
    sub = 'LAUNCHED INTO THE STANDS';
    bg = '#eab308';
    fg = '#090d16';
  } else if (type === 'WICKET') {
    headline = 'OUT! WICKET!';
    sub = 'BIG BREAKTHROUGH FOR THE BOWLING SIDE';
    bg = '#dc2626';
    fg = '#ffffff';
  } else if (type === 'DRS') {
    headline = 'DRS REVIEW';
    sub = 'OFFICIAL UMPIRE BALL-TRACKING CHECK';
    bg = '#2563eb';
    fg = '#ffffff';
  } else if (type === 'REPLAY') {
    headline = 'INSTANT REPLAY';
    sub = '0.5x SUPER SLOW MOTION ACTION';
    bg = '#f59e0b';
    fg = '#090d16';
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  const boxW = 540 * scaleF;
  const boxH = 92 * scaleF;
  const boxX = (width - boxW) / 2 + slideOffset;
  const boxY = height * 0.2;

  ctx.fillStyle = 'rgba(11, 15, 23, 0.94)';
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 6 * scaleF);
  ctx.fill();

  ctx.fillStyle = bg;
  drawRoundedRect(ctx, boxX, boxY, boxW, 52 * scaleF, 6 * scaleF);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.round(36 * scaleF)}px "Barlow Condensed", sans-serif`;
  ctx.fillText(headline, boxX + boxW / 2, boxY + 27 * scaleF);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `600 ${Math.round(13 * scaleF)}px "JetBrains Mono", monospace`;
  ctx.fillText(sub, boxX + boxW / 2, boxY + 72 * scaleF);

  ctx.restore();
}
