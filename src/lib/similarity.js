// Duplicate / similar proposal detection.
// Runs entirely in the browser with plain JavaScript (TF-IDF + cosine similarity),
// so it is instant, works offline and needs no AI call.
//
// Tricks that make it work for short civic texts in English and Turkish:
//  - diacritics are removed (ş -> s, ğ -> g) and Turkish dotless ı is mapped to i;
//  - words are cut to their first 5 letters ("prefix stemming"), a simple method that works
//    well for Turkish suffixes (otobüsler -> otobu) and English plurals (buses -> buses/bus);
//  - a small bilingual dictionary maps common Turkish civic words to an English
//    concept, so "Girne'de otobüs yok" can match "Buses in Kyrenia".

const STOPWORDS = new Set(`
a an the and or but if of to in on at for from by with without about into over under than then this that these those it its is are was were be been being
has have had do does did can could should would will may might must not no yes very more most less many much some any all each every other such
our we you your they their them there here what which who whom whose when where why how also just only too so as up out off again further once
please need needs needed lot lots really get got make made new
ve veya ile ama fakat ancak de da ki bu şu o bir çok daha en için gibi kadar göre sonra önce olan olarak olması oldu olur var yok değil mi mı mu mü
ise ya hem her hiç bazı tüm bütün biz siz onlar ben sen bizim sizin onların ne neden nasıl nerede çünkü yani artık hala hâlâ şey lazım gerek gerekiyor
`.split(/\s+/).filter(Boolean).map((w) => normalizeWord(w)));

// Turkish civic vocabulary -> shared English concept (matched on the 5-letter stem).
const CONCEPTS = {
  nicosia: ['lefko'],
  kyrenia: ['girne'],
  famagusta: ['gazim', 'magus', 'mağus'],
  morphou: ['guzel', 'güzel'],
  iskele: ['trikomo'],
  class: ['ders', 'dersl'],
  frequent: ['seyre', 'sefer'],
  waste: ['cop', 'çöp', 'atık', 'atik', 'garba', 'trash', 'rubbi', 'litte'],
  bin: ['kutu', 'kutus'],
  bus: ['otobu', 'dolmu'],
  transport: ['ulasi', 'ulaşı', 'toplu'],
  road: ['yol', 'yollar', 'cadde', 'sokak'],
  pothole: ['cukur', 'çukur'],
  traffic: ['trafi'],
  parking: ['otopa'],
  dog: ['kopek', 'köpek'],
  cat: ['kedi'],
  stray: ['sahip'],
  shelter: ['barin', 'barın'],
  animal: ['hayva'],
  hospital: ['hasta'],
  doctor: ['dokto', 'hekim'],
  health: ['sagli', 'sağlı'],
  school: ['okul', 'okull'],
  student: ['ogren', 'öğren'],
  university: ['unive', 'üniv'],
  teacher: ['ogret', 'öğret'],
  water: ['su', 'suyu', 'sular'],
  leak: ['sizin', 'sızın', 'sızıntı'],
  pipe: ['boru'],
  electricity: ['elekt'],
  power: ['kesin'],
  light: ['aydin', 'aydın', 'lamba'],
  plastic: ['plast'],
  recycle: ['geri', 'donus', 'dönüş'],
  beach: ['sahil', 'plaj'],
  pollution: ['kirli', 'kirle'],
  tree: ['agac', 'ağaç'],
  park: ['park', 'parkı', 'parkl'],
  playground: ['oyun'],
  price: ['fiyat', 'pahal'],
  job: ['is', 'iş', 'isler', 'istih', 'istihdam'],
  rent: ['kira'],
  housing: ['konut', 'yurt'],
  tourism: ['turiz'],
  crime: ['sucu', 'suç'],
  police: ['polis'],
  safety: ['guven', 'güven'],
  pedestrian: ['yaya'],
  crossing: ['gecid', 'geçit'],
  online: ['cevri', 'çevri', 'dijit'],
  internet: ['inter', 'wifi'],
  application: ['basvu', 'başvu'],
  queue: ['sira', 'sıra'],
  waiting: ['bekle'],
  elderly: ['yasli', 'yaşlı'],
  disabled: ['engel'],
  accessibility: ['erisi', 'erişi'],
  noise: ['gurul', 'gürül'],
  fire: ['yangi', 'yangı'],
  energy: ['enerj'],
  solar: ['gunes', 'güneş'],
  village: ['koy', 'köy'],
};

const STEM = 5;
const stemToConcept = new Map();
function normalizeWord(w) {
  return w
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}
for (const [concept, words] of Object.entries(CONCEPTS)) {
  for (const w of words) stemToConcept.set(normalizeWord(w).slice(0, STEM), concept);
}
// English words map onto their own stem, so the concept for "bus" and the stem "bus" coincide.
const conceptStem = (c) => normalizeWord(c).slice(0, STEM);

/** Split text into normalised, stemmed tokens. Exported for tests. */
export function tokenize(text) {
  const words = String(text || '')
    .split(/[^\p{L}\p{N}]+/u)
    .map(normalizeWord)
    .filter((w) => w.length >= 2 && !/^\d+$/.test(w));
  const out = [];
  for (const raw of words) {
    if (STOPWORDS.has(raw)) continue;
    let w = raw;
    if (w.length > 3 && /^[a-z]+$/.test(w) && !/ss$/.test(w)) {
      if (/(ses|xes|ches|shes)$/.test(w)) w = w.slice(0, -2); // buses -> bus, boxes -> box
      else if (w.endsWith('s')) w = w.slice(0, -1); // dogs -> dog
    }
    const stem = w.slice(0, STEM);
    if (stem.length < 2) continue;
    const concept = stemToConcept.get(stem);
    out.push(concept ? conceptStem(concept) : stem);
  }
  return out;
}

function docText(p) {
  // The title is weighted double: it carries the topic most clearly.
  return `${p.title} ${p.title} ${p.summary || ''} ${p.problem || ''} ${p.solution || ''}`;
}

function vectorize(tokens, idf) {
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  const vec = new Map();
  let norm = 0;
  for (const [t, n] of tf) {
    const w = (1 + Math.log(n)) * (idf.get(t) ?? idf.default);
    vec.set(t, w);
    norm += w * w;
  }
  return { vec, norm: Math.sqrt(norm) || 1 };
}

function cosine(a, b) {
  let dot = 0;
  const [small, big] = a.vec.size < b.vec.size ? [a, b] : [b, a];
  for (const [t, w] of small.vec) {
    const v = big.vec.get(t);
    if (v) dot += w * v;
  }
  return dot / (a.norm * b.norm);
}

/** Build a reusable index over a list of proposals. */
export function buildIndex(proposals) {
  const docs = proposals.map((p) => ({ p, tokens: tokenize(docText(p)) }));
  const df = new Map();
  for (const d of docs) for (const t of new Set(d.tokens)) df.set(t, (df.get(t) || 0) + 1);
  const N = docs.length + 1;
  const idf = new Map();
  for (const [t, n] of df) idf.set(t, Math.log(N / n) + 1);
  idf.default = Math.log(N) + 1; // unseen words are rare words
  for (const d of docs) d.v = vectorize(d.tokens, idf);
  return { docs, idf };
}

/**
 * Find proposals similar to a draft text.
 * Returns [{ proposal, score }] with score in 0..1, best first.
 */
export function findSimilar(index, { text, category, district, excludeId } = {}, { limit = 3, min = 0.2 } = {}) {
  const tokens = tokenize(text);
  if (tokens.length < 2) return [];
  const q = vectorize(tokens, index.idf);
  const out = [];
  for (const d of index.docs) {
    if (d.p.id === excludeId) continue;
    let score = cosine(q, d.v);
    if (score <= 0) continue;
    // Small boosts: same category / district make a real duplicate more likely.
    if (category && d.p.category === category) score += 0.05;
    if (district && d.p.district === district) score += 0.04;
    score = Math.min(1, score);
    if (score >= min) out.push({ proposal: d.p, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Proposals similar to an existing proposal. */
export function similarTo(index, p, opts) {
  return findSimilar(index, { text: docText(p), category: p.category, district: p.district, excludeId: p.id }, opts);
}

/** Likely duplicate pairs across the whole platform (for moderators and institutions). */
export function duplicatePairs(index, min = 0.42) {
  const pairs = [];
  const { docs } = index;
  for (let i = 0; i < docs.length; i++) {
    for (let j = i + 1; j < docs.length; j++) {
      let score = cosine(docs[i].v, docs[j].v);
      if (docs[i].p.category === docs[j].p.category) score += 0.05;
      if (score >= min) pairs.push({ a: docs[i].p, b: docs[j].p, score: Math.min(1, score) });
    }
  }
  return pairs.sort((x, y) => y.score - x.score);
}
