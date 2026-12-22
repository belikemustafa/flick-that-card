import fs from 'node:fs';
import path from 'node:path';

const ANIME_QUERIES = {
  naruto: {
    mediaSearches: ['Naruto: Shippuden', 'Naruto'],
    characters: [
      { id: 'sasuke', search: 'Sasuke Uchiha', match: ['Sasuke Uchiha'] },
      { id: 'kakashi', search: 'Kakashi Hatake', match: ['Kakashi Hatake'] },
      { id: 'itachi', search: 'Itachi Uchiha', match: ['Itachi Uchiha'] },
      { id: 'madara', search: 'Madara Uchiha', match: ['Madara Uchiha'] },
      { id: 'sakura', search: 'Sakura Haruno', match: ['Sakura Haruno'] },
      { id: 'gaara', search: 'Gaara', match: ['Gaara'] },
      { id: 'jiraiya', search: 'Jiraiya', match: ['Jiraiya'] },
      { id: 'minato', search: 'Minato Namikaze', match: ['Minato Namikaze'] },
      { id: 'pain', search: 'Nagato', match: ['Nagato', 'Pain'] },
    ],
  },
  onepiece: {
    mediaSearches: ['One Piece'],
    characters: [
      { id: 'zoro', search: 'Roronoa Zoro', match: ['Zoro Roronoa', 'Roronoa Zoro'] },
      { id: 'sanji', search: 'Sanji', match: ['Sanji'] },
      { id: 'nami', search: 'Nami', match: ['Nami'] },
      { id: 'law', search: 'Trafalgar Law', match: ['Law Trafalgar', 'Trafalgar Law'] },
      { id: 'ace', search: 'Portgas D. Ace', match: ['Ace Portgas', 'Portgas D. Ace'] },
      { id: 'shanks', search: 'Shanks', match: ['Shanks'] },
      { id: 'robin', search: 'Nico Robin', match: ['Robin Nico', 'Nico Robin'] },
      { id: 'kaido', search: 'Kaidou', match: ['Kaidou', 'Kaido'] },
      { id: 'mihawk', search: 'Dracule Mihawk', match: ['Mihawk Dracule', 'Dracule Mihawk'] },
    ],
  },
  berserk: {
    mediaSearches: ['Kenpuu Denki Berserk', 'Berserk'],
    characters: [
      { id: 'griffith', search: 'Griffith', match: ['Griffith'] },
      { id: 'casca', search: 'Casca', match: ['Casca'] },
      { id: 'skullknight', search: 'Skull Knight', match: ['Skull Knight', 'Dokuro no Kishi'] },
      { id: 'zodd', search: 'Zodd', match: ['Zodd', 'Nosferatu Zodd'] },
      { id: 'schierke', search: 'Schierke', match: ['Schierke'] },
      { id: 'serpico', search: 'Serpico', match: ['Serpico'] },
      { id: 'farnese', search: 'Farnese de Vandimion', match: ['Farnese'] },
      { id: 'puck', search: 'Puck', match: ['Puck'] },
      { id: 'judeau', search: 'Judeau', match: ['Judeau'] },
    ],
  },
  chainsawman: {
    mediaSearches: ['Chainsaw Man'],
    characters: [
      { id: 'power', search: 'Power', match: ['Power'] },
      { id: 'aki', search: 'Aki Hayakawa', match: ['Aki Hayakawa'] },
      { id: 'makima', search: 'Makima', match: ['Makima'] },
      { id: 'pochita', search: 'Pochita', match: ['Pochita'] },
      { id: 'kishibe', search: 'Kishibe', match: ['Kishibe'] },
      { id: 'himeno', search: 'Himeno', match: ['Himeno'] },
      { id: 'reze', search: 'Reze', match: ['Reze'] },
      { id: 'kobeni', search: 'Kobeni Higashiyama', match: ['Kobeni Higashiyama', 'Kobeni'] },
      { id: 'angeldevil', search: 'Angel Devil', match: ['Angel', 'Tenshi no Akuma', 'Angel Devil'] },
    ],
  },
  aot: {
    mediaSearches: ['Shingeki no Kyojin'],
    characters: [
      { id: 'eren', search: 'Eren Yeager', match: ['Eren Yeager', 'Eren Jaeger'] },
      { id: 'mikasa', search: 'Mikasa Ackerman', match: ['Mikasa Ackerman'] },
      { id: 'armin', search: 'Armin Arlert', match: ['Armin Arlert'] },
      { id: 'erwin', search: 'Erwin Smith', match: ['Erwin Smith'] },
      { id: 'hange', search: 'Hange Zoe', match: ['Hange Zoe', 'Hans Zoe'] },
      { id: 'reiner', search: 'Reiner Braun', match: ['Reiner Braun'] },
      { id: 'annie', search: 'Annie Leonhart', match: ['Annie Leonhart'] },
      { id: 'zeke', search: 'Zeke Yeager', match: ['Zeke Yeager', 'Zeke Jaeger'] },
      { id: 'jean', search: 'Jean Kirstein', match: ['Jean Kirstein'] },
    ],
  },
  dragonball: {
    mediaSearches: ['Dragon Ball Z', 'Dragon Ball Super'],
    characters: [
      { id: 'vegeta', search: 'Vegeta', match: ['Vegeta'] },
      { id: 'gohan', search: 'Son Gohan', match: ['Gohan Son', 'Son Gohan'] },
      { id: 'piccolo', search: 'Piccolo', match: ['Piccolo'] },
      { id: 'trunks', search: 'Trunks', match: ['Trunks'] },
      { id: 'frieza', search: 'Freeza', match: ['Freeza', 'Frieza'] },
      { id: 'cell', search: 'Cell', match: ['Cell'] },
      { id: 'buu', search: 'Majin Buu', match: ['Majin Buu', 'Boo'] },
      { id: 'broly', search: 'Broly', match: ['Broly', 'Broli'] },
      { id: 'beerus', search: 'Beerus', match: ['Beerus'] },
    ],
  },
  demonslayer: {
    mediaSearches: ['Kimetsu no Yaiba'],
    characters: [
      { id: 'nezuko', search: 'Nezuko Kamado', match: ['Nezuko Kamado'] },
      { id: 'zenitsu', search: 'Zenitsu Agatsuma', match: ['Zenitsu Agatsuma'] },
      { id: 'inosuke', search: 'Inosuke Hashibira', match: ['Inosuke Hashibira'] },
      { id: 'rengoku', search: 'Kyoujurou Rengoku', match: ['Kyoujurou Rengoku', 'Kyojuro Rengoku'] },
      { id: 'giyu', search: 'Giyuu Tomioka', match: ['Giyuu Tomioka', 'Giyu Tomioka'] },
      { id: 'tengen', search: 'Tengen Uzui', match: ['Tengen Uzui'] },
      { id: 'shinobu', search: 'Shinobu Kochou', match: ['Shinobu Kochou', 'Shinobu Kocho'] },
      { id: 'akaza', search: 'Akaza', match: ['Akaza'] },
      { id: 'muzan', search: 'Muzan Kibutsuji', match: ['Muzan Kibutsuji'] },
    ],
  },
  jjk: {
    mediaSearches: ['Jujutsu Kaisen'],
    characters: [
      { id: 'yuji', search: 'Yuuji Itadori', match: ['Yuuji Itadori', 'Yuji Itadori'] },
      { id: 'megumi', search: 'Megumi Fushiguro', match: ['Megumi Fushiguro'] },
      { id: 'nobara', search: 'Nobara Kugisaki', match: ['Nobara Kugisaki'] },
      { id: 'sukuna', search: 'Ryoumen Sukuna', match: ['Sukuna', 'Ryoumen Sukuna'] },
      { id: 'yuta', search: 'Yuuta Okkotsu', match: ['Yuuta Okkotsu', 'Yuta Okkotsu'] },
      { id: 'nanami', search: 'Kento Nanami', match: ['Kento Nanami'] },
      { id: 'maki', search: 'Maki Zenin', match: ['Maki Zenin'] },
      { id: 'toji', search: 'Touji Fushiguro', match: ['Touji Fushiguro', 'Toji Fushiguro'] },
      { id: 'geto', search: 'Suguru Getou', match: ['Suguru Getou', 'Suguru Geto'] },
    ],
  },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gql(query, variables) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    if (res.status === 429) {
      const wait = Number(res.headers.get('Retry-After') || 15) * 1000;
      console.log(`Rate limited, waiting ${wait}ms...`);
      await sleep(wait);
      continue;
    }
    const json = await res.json();
    if (json.errors && attempt < 3) {
      await sleep(1500);
      continue;
    }
    return json.data;
  }
  throw new Error('AniList GraphQL failed after retries');
}

const MEDIA_QUERY = `
query ($search: String, $type: MediaType) {
  Media(search: $search, type: $type) {
    title { romaji english }
    characters(perPage: 50, sort: [FAVOURITES_DESC]) {
      nodes {
        id
        name { full alternative }
        image { large }
      }
    }
  }
}
`;

const CHAR_QUERY = `
query ($search: String) {
  Page(perPage: 10) {
    characters(search: $search, sort: [FAVOURITES_DESC]) {
      id
      name { full alternative }
      image { large }
      media(perPage: 5) {
        nodes { title { romaji english } }
      }
    }
  }
}
`;

function norm(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findInNodes(nodes, matchList) {
  const targets = matchList.map(norm);
  for (const node of nodes) {
    const names = [node.name?.full, ...(node.name?.alternative || [])].map(norm);
    for (const t of targets) {
      if (names.some((n) => n === t)) {
        return node;
      }
    }
  }
  for (const node of nodes) {
    const names = [node.name?.full, ...(node.name?.alternative || [])].map(norm);
    for (const t of targets) {
      if (names.some((n) => n.includes(t) || t.includes(n))) {
        return node;
      }
    }
  }
  return null;
}

async function main() {
  const results = {};

  for (const [series, cfg] of Object.entries(ANIME_QUERIES)) {
    const pool = [];
    for (const title of cfg.mediaSearches) {
      const animeData = await gql(MEDIA_QUERY, { search: title, type: 'ANIME' });
      if (animeData?.Media?.characters?.nodes) {
        pool.push(...animeData.Media.characters.nodes);
      }
      await sleep(750);
    }
    // Also fetch manga pool for Berserk / Chainsaw Man / JJK characters introduced later
    const mangaData = await gql(MEDIA_QUERY, { search: cfg.mediaSearches[0], type: 'MANGA' });
    if (mangaData?.Media?.characters?.nodes) {
      pool.push(...mangaData.Media.characters.nodes);
    }
    await sleep(750);

    for (const ch of cfg.characters) {
      let found = findInNodes(pool, ch.match);
      if (!found) {
        const pageData = await gql(CHAR_QUERY, { search: ch.search });
        const candidates = pageData?.Page?.characters || [];
        const seriesHints = cfg.mediaSearches.map((s) => norm(s));
        // Prefer candidate whose media titles overlap with the anime
        found =
          candidates.find((c) => {
            const mTitles = (c.media?.nodes || [])
              .flatMap((m) => [m.title?.romaji, m.title?.english])
              .map(norm);
            return seriesHints.some((h) => mTitles.some((mt) => mt.includes(h) || h.includes(mt)));
          }) || candidates[0];
        await sleep(750);
      }
      if (!found?.image?.large) {
        throw new Error(`Could not resolve AniList art for ${series}/${ch.id} (${ch.search})`);
      }
      results[ch.id] = {
        series,
        matchedName: found.name.full,
        artUrl: found.image.large,
      };
      console.log(`[OK] ${series}/${ch.id} -> ${found.name.full} (${found.image.large})`);
    }
  }

  const outPath = path.resolve('scripts/anilist-portraits.json');
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
  console.log(`\nResolved ${Object.keys(results).length}/72 portraits to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
