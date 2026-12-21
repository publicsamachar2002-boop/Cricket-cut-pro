import { MatchState } from '../types/cricket';
import {
  calcEconomy,
  calcRunRate,
  calcStrikeRate,
  formatOvers,
  getActiveInnings,
  getTeamById,
} from './cricketEngine';

export function exportScorecardAsPng(match: MatchState): void {
  const inn = getActiveInnings(match);
  const bt = getTeamById(match, inn.battingTeamId);
  const bw = getTeamById(match, inn.bowlingTeamId);

  const batters = inn.battingOrder
    .map((id) => inn.battingStats[id])
    .filter(Boolean)
    .slice(0, 11);
  const bowlers = inn.bowlingOrder
    .map((id) => inn.bowlingStats[id])
    .filter(Boolean)
    .slice(0, 7);

  const width = 1080;
  const height = Math.max(920, 420 + batters.length * 42 + bowlers.length * 42 + 170);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep stadium canvas
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#0B111E');
  bg.addColorStop(1, '#0F172A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Accent header strip
  ctx.fillStyle = bt.color;
  ctx.fillRect(0, 0, width, 10);

  // Match title
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(
    `${match.title || `${match.teamA.name} vs ${match.teamB.name}`}  ·  ${match.rules.format}${match.venue ? `  ·  ${match.venue}` : ''}`,
    52,
    62
  );

  // Main score hero
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 56px system-ui, sans-serif';
  ctx.fillText(`${bt.name}`, 52, 134);

  ctx.fillStyle = '#FBBF24';
  ctx.font = '800 68px ui-monospace, monospace';
  const scoreTxt = `${inn.runs}/${inn.wickets}`;
  ctx.fillText(scoreTxt, 52, 212);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 30px ui-monospace, monospace';
  ctx.fillText(
    `(${formatOvers(inn.legalBalls)} ov)   RR ${calcRunRate(inn.runs, inn.legalBalls)}`,
    320,
    206
  );

  if (match.status === 'COMPLETED' && match.resultText) {
    ctx.fillStyle = '#34D399';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(match.resultText, 52, 256);
  } else if (inn.target !== null) {
    const need = Math.max(0, inn.target - inn.runs);
    ctx.fillStyle = '#34D399';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(`Target ${inn.target}  ·  Need ${need} runs to win`, 52, 256);
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(`vs ${bw.name}  ·  Innings ${inn.inningsNumber}`, 52, 256);
  }

  // Divider
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 286);
  ctx.lineTo(width - 52, 286);
  ctx.stroke();

  // Batting table header
  let y = 326;
  ctx.fillStyle = '#FBBF24';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('BATTING', 52, y);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillText('R', 680, y);
  ctx.fillText('B', 750, y);
  ctx.fillText('4s', 820, y);
  ctx.fillText('6s', 890, y);
  ctx.fillText('SR', 960, y);

  y += 22;
  batters.forEach((b, i) => {
    y += 38;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(42, y - 26, width - 84, 36);
    }
    ctx.fillStyle = b.isOut ? '#E2E8F0' : '#FFFFFF';
    ctx.font = b.isOut ? '500 20px system-ui, sans-serif' : '700 20px system-ui, sans-serif';
    ctx.fillText(`${b.name}${b.isOut ? '' : '*'}`, 52, y);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 16px system-ui, sans-serif';
    ctx.fillText(b.dismissalText.slice(0, 32), 320, y);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.fillText(String(b.runs), 680, y);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 19px ui-monospace, monospace';
    ctx.fillText(String(b.balls), 750, y);
    ctx.fillText(String(b.fours), 820, y);
    ctx.fillText(String(b.sixes), 890, y);
    ctx.fillText(calcStrikeRate(b.runs, b.balls), 960, y);
  });

  // Extras
  y += 48;
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(
    `Extras: ${inn.extras.total}  (w ${inn.extras.wides}, nb ${inn.extras.noBalls}, b ${inn.extras.byes}, lb ${inn.extras.legByes}${inn.extras.penalties ? `, p ${inn.extras.penalties}` : ''})`,
    52,
    y
  );

  // Bowling table
  y += 58;
  ctx.fillStyle = '#34D399';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('BOWLING', 52, y);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillText('O', 610, y);
  ctx.fillText('M', 690, y);
  ctx.fillText('R', 760, y);
  ctx.fillText('W', 835, y);
  ctx.fillText('ECON', 915, y);

  y += 22;
  bowlers.forEach((bwEntry, i) => {
    y += 38;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(42, y - 26, width - 84, 36);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(bwEntry.name, 52, y);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 19px ui-monospace, monospace';
    ctx.fillText(formatOvers(bwEntry.legalBalls), 610, y);
    ctx.fillText(String(bwEntry.maidens), 690, y);
    ctx.fillText(String(bwEntry.runs), 760, y);
    ctx.fillStyle = bwEntry.wickets > 0 ? '#F87171' : '#FFFFFF';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.fillText(String(bwEntry.wickets), 835, y);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 19px ui-monospace, monospace';
    ctx.fillText(calcEconomy(bwEntry.runs, bwEntry.legalBalls), 915, y);
  });

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = '500 17px system-ui, sans-serif';
  ctx.fillText(`Generated by CreaseCut Studio  ·  ${match.dateIso}`, 52, height - 34);

  const link = document.createElement('a');
  link.download = `${bt.shortName}_vs_${bw.shortName}_Scorecard.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
