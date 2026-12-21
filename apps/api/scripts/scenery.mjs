import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { openSceneryDb } from '../src/scenery-db.js';
import { createWikimediaSource } from '../src/wikimedia-scenery.js';

const env = fileURLToPath(new URL('../../../.env', import.meta.url));
if (existsSync(env)) loadEnvFile(env);
const [command, ...args] = process.argv.slice(2);
let db;
try {
  db = openSceneryDb();
  if (command === 'status') {
    const { featured, places } = db.explore();
    console.log(JSON.stringify({ published: places.length, pending: db.pending().length, featured }, null, 2));
  } else if (command === 'pending') {
    console.log(JSON.stringify(db.pending(), null, 2));
  } else if (command === 'import' || command === 'discover') {
    const [type, ...input] = args;
    const source = createWikimediaSource();
    const ids = command === 'discover' ? await source.discover(type) : [...new Set(input)];
    if (!ids.length && command === 'discover') console.log('没有找到符合条件的地点。');
    else {
      const { candidates, skipped } = await source.fetchCandidates(ids, type);
      const staged = candidates.filter(item => db.stage(item)).map(item => item.qid);
      console.log(JSON.stringify({ staged, skipped }, null, 2));
    }
  } else if (command === 'review') {
    const item = db.getCandidate(args[0]);
    if (!item || item.publishedAt) throw new Error('没有待审核的候选景观。');
    console.log(JSON.stringify({
      qid: item.qid, approved: false, name: [item.name.zh, item.name.ja], romaji: item.name.en,
      area: ['', ''], teaser: ['', ''], text: ['', ''], urls: [item.official[0] ?? '', item.official[0] ?? ''],
      link: ['', ''],
    }, null, 2));
  } else if (command === 'publish') {
    if (args.length !== 1) throw new Error('请提供一个审核 JSON 文件。');
    const review = JSON.parse(readFileSync(args[0], 'utf8').replace(/^\uFEFF/, ''));
    const place = db.publish(review.qid, review);
    console.log(`已发布 ${place.id} · ${place.name[0]}`);
  } else {
    throw new Error('用法：scenery -- status | pending | discover <分类> | import <分类> <Q编号...> | review <Q编号> | publish <审核文件>');
  }
} catch (error) {
  console.error(`景观库：${error.message}${error.cause?.code ? ` (${error.cause.code})` : ''}`);
  process.exitCode = 1;
} finally {
  db?.close();
}