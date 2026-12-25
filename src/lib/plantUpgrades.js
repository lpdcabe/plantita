import { PLANT_REWARDS, stageFor } from './garden.js';

// Compare a confirmed award with its saved starting points, never with an
// animation frame or a refreshed classroom. One student gets one celebration,
// even when the same award earns both a growth stage and a decoration.
export function plantUpgrades(students, celebration) {
  if (!celebration) return [];
  const selected = celebration.studentIds === 'all' ? null : new Set(celebration.studentIds);
  return students.flatMap(student => {
    const previousPoints = celebration.previousPoints?.[student.id];
    if ((selected && !selected.has(student.id)) || !Number.isFinite(previousPoints) || student.points <= previousPoints) return [];
    const stage = stageFor(student.points);
    const newStage = stage.at > stageFor(previousPoints).at ? stage : null;
    const rewards = PLANT_REWARDS.filter(reward => previousPoints < reward.at && student.points >= reward.at);
    return newStage || rewards.length ? [{ student: { ...student }, previousPoints, stage: newStage, rewards }] : [];
  });
}
