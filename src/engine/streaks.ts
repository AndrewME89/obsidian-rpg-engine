import type RPGEnginePlugin from '../main';
import { addHistory } from './history';
import { scaleShardReward } from './balance';

export function updateStreaks(plugin: RPGEnginePlugin) {
  if (!plugin.settings.enableStreaks) return;

  const today = new Date();
  const current = today.toISOString().slice(0, 10);
  const last = plugin.state.streaks.lastActiveDate;

  if (!last) {
    plugin.state.streaks.daily = 1;
    plugin.state.streaks.weekly = 1;
    plugin.state.streaks.lastActiveDate = current;
    return;
  }

  if (last === current) return;

  const diffMs = new Date(current).getTime() - new Date(last).getTime();
  const diffDays = Math.round(diffMs / 86400000);

  if (diffDays === 1) {
    plugin.state.streaks.daily += 1;
    if (plugin.state.streaks.daily % 7 === 0) {
      const shards = scaleShardReward(plugin, 2);
      plugin.state.economy.shards += shards;
      addHistory(plugin, 'streak', `Reached a ${plugin.state.streaks.daily}-day streak`, { shards, streak: 1 });
    }
  } else if (diffDays > 1) {
    if (plugin.state.streaks.streakShieldCharges > 0) {
      plugin.state.streaks.streakShieldCharges -= 1;
      addHistory(plugin, 'streak', 'A streak shield prevented a total collapse.', { streakShield: -1 });
    } else {
      plugin.state.streaks.daily = 1;
    }
  }

  plugin.state.streaks.weekly = Math.max(1, Math.ceil(plugin.state.streaks.daily / 7));
  plugin.state.streaks.lastActiveDate = current;
}
