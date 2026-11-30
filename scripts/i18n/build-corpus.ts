/**
 * Collects every English string the seven extra languages need into one JSON file
 * (scripts/i18n/corpus.json), which translate.mjs turns into src/locales/<lang>.ts.
 *   npx tsx scripts/i18n/build-corpus.ts
 */
import fs from 'node:fs';
import { PLAYBOOKS } from '../../src/data/playbooks';
import { QUESTION_IDS, questionText } from '../../src/data/playbooks/questions';
import { STEP_IDS, stepText } from '../../src/data/playbooks/steps';
import { CHANNEL_IDS, OPENERS, T, channelLabel } from '../../src/lib/assist/text';
import { SCRIPT_EN } from '../../src/lib/generate/script';
import { EN_STRINGS, TIME_EN } from '../../src/lib/i18n';
import { SAMPLE_EN } from '../../src/lib/samples';

const corpus = {
  ui: { ...EN_STRINGS },
  time: TIME_EN,
  steps: Object.fromEntries(STEP_IDS.map((id) => [id, stepText(id, 'en')])),
  questions: Object.fromEntries(QUESTION_IDS.map((id) => [id, questionText(id, 'en')])),
  titles: Object.fromEntries(PLAYBOOKS.map((p) => [p.id, p.title[0]])),
  phrases: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.en])),
  openers: OPENERS.map((o) => o.en),
  channels: Object.fromEntries(CHANNEL_IDS.map((c) => [c, channelLabel(c, 'en')])),
  script: SCRIPT_EN,
  sample: SAMPLE_EN,
};
// the brand name and pure numbers/URLs need no translation
delete (corpus.ui as Record<string, string>)['app.name'];
fs.writeFileSync(new URL('./corpus.json', import.meta.url), JSON.stringify(corpus, null, 2));
const strings = Object.values(corpus).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v as Record<string, string>)));
console.log(`${strings.length} strings, ${strings.join('').length} characters`);
