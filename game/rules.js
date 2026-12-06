import { questions } from './questions.js';

export const ROUND_COUNT = 7;
export const categories = [...new Set(questions.map(q => q.category))];
function generator(seed) {
  let state = 2166136261;
  for (const char of String(seed)) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function shuffle(items, random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function deck(seed) {
  const random = generator(seed);
  const pool = shuffle(questions, random);
  const selected = shuffle(categories, random).map(c => pool.find(q => q.category === c));
  selected.push(pool.find(q => !selected.includes(q)));
  return selected.map(q => ({...q, options: shuffle(q.answers, random)}));
}
export function player(name) { return {name, score:0, streak:0, best:0, hits:0, boost:true}; }
export function value(round) { return round === 6 ? 1500 : 500 + 100 * round; }
export function judge(p, question, round, choice, boost) {
  const correct = choice === question.answers[0];
  const base = value(round);
  const use = Boolean(boost && p.boost && choice !== null);
  const series = correct && p.streak >= 2 ? 200 : 0;
  const delta = correct ? base * (use ? 2 : 1) + series : use ? -base : 0;
  const streak = correct ? p.streak + 1 : 0;
  return {player:{...p,score:p.score+delta,streak,best:Math.max(p.best,streak),hits:p.hits+Number(correct),boost:p.boost&&!use},delta,choice,correct,use,series};
}
export function ranking(players) { return [...players].sort((a,b)=>b.score-a.score); }
export function dayKey(date = new Date()) { return date.toISOString().slice(0,10); }
