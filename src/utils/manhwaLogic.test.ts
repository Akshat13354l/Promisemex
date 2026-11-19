import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLocalVotesToPosts,
  applyVote,
  countTotalComments,
  filterCharacters,
  filterSeries,
  findManhwaMatchesAndAnswer,
  insertNestedReply,
  mergeEpisodeIntoSeries,
  normalizeVercelApiUrl,
  resolveSyncTransport,
  sortRedditPosts,
  updateCommentVote,
  upsertById,
  validateCharacterInput,
  validateEpisodeUpload,
  validateSocialHandle,
} from './manhwaLogic';
import {
  ManhwaCharacter,
  ManhwaSeries,
  RedditComment,
  RedditPost,
} from '../types/manhwa';

test('filterSeries filters by genre and search query', () => {
  const series: ManhwaSeries[] = [
    {
      id: 's1',
      title: 'Eclipse Sovereign',
      creator: 'Hana Studio',
      genre: 'Fantasy',
      synopsis: 'A dark rooftop swordsman awakens.',
      coverRef: '/a.jpg',
      updateDay: 'Mon',
      views: 1200,
      likes: 90,
      episodes: [],
    },
    {
      id: 's2',
      title: 'Seoul Station 04',
      creator: 'Minho',
      genre: 'Romance',
      synopsis: 'Cherry blossoms at platform 3.',
      coverRef: '/b.jpg',
      updateDay: 'Tue',
      views: 800,
      likes: 70,
      episodes: [],
    },
  ];

  assert.equal(filterSeries(series, 'All', '').length, 2);
  assert.equal(filterSeries(series, 'Romance', '').length, 1);
  assert.equal(filterSeries(series, 'All', 'swordsman')[0].id, 's1');
  assert.equal(filterSeries(series, 'Action', 'eclipse').length, 0);
});

test('Reddit vote toggling, sorting, and nested reply insertion work cleanly', () => {
  const v1 = applyVote(10, 0, 1);
  assert.deepEqual(v1, { score: 11, userVote: 1 });
  const v2 = applyVote(v1.score, v1.userVote, 1);
  assert.deepEqual(v2, { score: 10, userVote: 0 });
  const v3 = applyVote(v2.score, v2.userVote, -1);
  assert.deepEqual(v3, { score: 9, userVote: -1 });

  const tree: RedditComment[] = [
    {
      id: 'c1',
      author: 'u/reader1',
      body: 'Incredible panel shading!',
      score: 4,
      userVote: 0,
      createdAt: '2026-11-19T00:00:00Z',
      replies: [],
    },
  ];

  const withReply = insertNestedReply(tree, 'c1', {
    id: 'c2',
    author: 'u/creator',
    body: 'Thank you!',
    score: 1,
    userVote: 1,
    createdAt: '2026-11-19T01:00:00Z',
    replies: [],
  });
  assert.equal(countTotalComments(withReply), 2);
  assert.equal(withReply[0].replies[0].id, 'c2');

  const votedTree = updateCommentVote(withReply, 'c2', -1);
  assert.equal(votedTree[0].replies[0].score, -1);

  const posts: RedditPost[] = [
    {
      id: 'p1',
      channel: 'r/promiseme',
      author: 'u/a',
      title: 'Older popular post',
      body: 'Great art',
      score: 25,
      userVote: 0,
      createdAt: '2026-11-18T00:00:00Z',
      comments: withReply,
    },
    {
      id: 'p2',
      channel: 'r/promiseme',
      author: 'u/b',
      title: 'Brand new post',
      body: 'Fresh chapter',
      score: 2,
      userVote: 0,
      createdAt: '2026-11-19T06:00:00Z',
      comments: [],
    },
  ];

  assert.equal(sortRedditPosts(posts, 'top', 'all')[0].id, 'p1');
  assert.equal(sortRedditPosts(posts, 'new', 'all')[0].id, 'p2');
});

test('episode upload and social handle validation catch missing inputs', () => {
  assert.equal(
    validateEpisodeUpload({
      title: 'Ep 1',
      format: 'images',
      imageCount: 0,
      hasPdf: false,
    }).valid,
    false
  );
  assert.equal(
    validateEpisodeUpload({
      title: 'Ep 2 PDF',
      format: 'pdf',
      imageCount: 0,
      hasPdf: true,
    }).valid,
    true
  );

  const handleOk = validateSocialHandle({
    platform: 'Instagram',
    handle: '@promiseme_official',
    url: 'instagram.com/promiseme_official',
  });
  assert.equal(handleOk.valid, true);
  assert.equal(
    handleOk.normalizedUrl,
    'https://instagram.com/promiseme_official'
  );

  const handleBad = validateSocialHandle({
    platform: 'YouTube',
    handle: '',
    url: 'youtube.com',
  });
  assert.equal(handleBad.valid, false);
});

test('character validation, filtering, and AI manhwa finder work reliably', () => {
  const badChar = validateCharacterInput({
    seriesId: 's1',
    name: 'Kael',
    height: '',
    weight: '72 kg',
    powerLevel: 'S-Rank',
    description: 'Blade warrior',
    backstory: 'Exiled from the clan.',
  });
  assert.equal(badChar.valid, false);

  const okChar = validateCharacterInput({
    seriesId: 's1',
    name: 'Kael Vance',
    height: '183 cm',
    weight: '75 kg',
    powerLevel: 'S-Rank · 9,400',
    description: 'Dual emerald sword wielder.',
    backstory: 'Trained beneath Neo-Silla after the twin moons fractured.',
  });
  assert.equal(okChar.valid, true);

  const characters: ManhwaCharacter[] = [
    {
      id: 'ch1',
      seriesId: 's1',
      name: 'Kael Vance',
      role: 'Protagonist',
      height: '183 cm',
      weight: '75 kg',
      powerLevel: 'S-Rank · 9,400',
      description: 'Dual emerald sword wielder.',
      backstory: 'Survived the fall of Clan Vance.',
      createdAt: '2026-11-19T00:00:00Z',
    },
    {
      id: 'ch2',
      seriesId: 's2',
      name: 'Minji Seo',
      role: 'Lead Illustrator',
      height: '164 cm',
      weight: '52 kg',
      powerLevel: 'Creative Lv. 88',
      description: 'Carries a leather sketchbook at Platform 3.',
      backstory: 'Moved to Seoul for art academy.',
      createdAt: '2026-11-19T00:00:00Z',
    },
  ];

  assert.equal(filterCharacters(characters, 's1', '').length, 1);
  assert.equal(filterCharacters(characters, 'all', 'S-Rank')[0].id, 'ch1');

  const series: ManhwaSeries[] = [
    {
      id: 's1',
      title: 'Eclipse Sovereign',
      creator: 'Kaelen Studio',
      genre: 'Fantasy',
      synopsis: 'An exiled blade-smith climbs the Obsidian Spire.',
      coverRef: '/a.jpg',
      updateDay: 'MON',
      views: 1000,
      likes: 100,
      episodes: [],
    },
    {
      id: 's2',
      title: 'Seoul Station 04',
      creator: 'Minji & Han',
      genre: 'Romance',
      synopsis: 'Sketchbooks traded on the morning train.',
      coverRef: '/b.jpg',
      updateDay: 'WED',
      views: 900,
      likes: 80,
      episodes: [],
    },
  ];

  const fantasySearch = findManhwaMatchesAndAnswer(
    'mujhe fantasy manhwa dudhke de',
    series,
    characters
  );
  assert.ok(fantasySearch.matchedSeriesIds.includes('s1'));

  const pdfGuide = findManhwaMatchesAndAnswer(
    'manhwa pdf format me upload kaise kare',
    series,
    characters
  );
  assert.ok(pdfGuide.reply.includes('PDF Manhwa Format'));
});

test('idempotent global sync mergers prevent duplicate entries and preserve local votes', () => {
  const initial = [{ id: 'a', val: 1 }, { id: 'b', val: 2 }];
  const deduped = upsertById(initial, { id: 'a', val: 99 }, true);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].val, 99);

  const appended = upsertById(deduped, { id: 'c', val: 3 }, true);
  assert.equal(appended.length, 3);
  assert.equal(appended[0].id, 'c');

  const series: ManhwaSeries[] = [
    {
      id: 's1',
      title: 'Eclipse',
      creator: 'Studio',
      genre: 'Fantasy',
      synopsis: 'Story',
      coverRef: '/c.jpg',
      updateDay: 'MON',
      views: 1,
      likes: 1,
      episodes: [],
    },
  ];
  const ep = {
    id: 'ep1',
    seriesId: 's1',
    number: 1,
    title: 'Ep 1',
    format: 'pdf' as const,
    pageImageRefs: [],
    pdfRef: '/api/media/pdf_1',
    likes: 1,
    publishedAt: '2026-11-19T00:00:00Z',
  };
  const mergedOnce = mergeEpisodeIntoSeries(series, 's1', ep);
  const mergedTwice = mergeEpisodeIntoSeries(mergedOnce, 's1', ep);
  assert.equal(mergedTwice[0].episodes.length, 1);

  const remotePosts: RedditPost[] = [
    {
      id: 'post_1',
      channel: 'r/promiseme',
      author: 'u/a',
      title: 'Global post',
      body: 'Hello all',
      score: 42,
      userVote: 0,
      createdAt: '2026-11-19T00:00:00Z',
      comments: [
        {
          id: 'com_1',
          author: 'u/b',
          body: 'Global reply',
          score: 5,
          userVote: 0,
          createdAt: '2026-11-19T00:00:00Z',
          replies: [],
        },
      ],
    },
  ];
  const hydrated = applyLocalVotesToPosts(remotePosts, { post_1: 1, com_1: -1 });
  assert.equal(hydrated[0].userVote, 1);
  assert.equal(hydrated[0].comments[0].userVote, -1);
});

test('sync transport selects websocket vs polling vs offline and normalizes Vercel API paths', () => {
  assert.equal(
    resolveSyncTransport({ ok: true, syncEnabled: true, wsEnabled: true }),
    'websocket'
  );
  assert.equal(
    resolveSyncTransport({ ok: true, syncEnabled: true, wsEnabled: false }),
    'polling'
  );
  assert.equal(resolveSyncTransport({ ok: false }), 'offline');
  assert.equal(resolveSyncTransport(null), 'offline');

  assert.equal(normalizeVercelApiUrl('/api/health'), '/api/health');
  assert.equal(normalizeVercelApiUrl('/state'), '/api/state');
  assert.equal(normalizeVercelApiUrl('series/s1/view'), '/api/series/s1/view');
  assert.equal(normalizeVercelApiUrl(''), '/api');
});

