/* Network statistics, computed one way everywhere: at build time from the roster (the numbers in the static HTML),
   in the browser when the API can't be reached, and by the API itself from the database (GET /api/stats). */
export function statsOf(members, posts = []) {
  const pub = members.filter((m) => (m.visibility || 'public') === 'public');
  const verified = pub.filter((m) => (m.status || 'verified') === 'verified');
  return {
    people: pub.length,
    verified: verified.length,
    revoked: members.filter((m) => m.status === 'revoked').length,
    posts: posts.length,
    cities: new Set(verified.map((m) => m.city).filter(Boolean)).size,
    industries: new Set(verified.map((m) => m.industry).filter(Boolean)).size
  };
}

/* The words beside each count, singular and plural, the same in the static HTML and after a refresh. */
export const STAT_WORDS = {
  people: ['person on Trulinq', 'people on Trulinq'],
  verified: ['verified profile', 'verified profiles'],
  posts: ['post shared', 'posts shared'],
  cities: ['city', 'cities'],
  revoked: ['stamp revoked', 'stamps revoked']
};
export const statWord = (key, n) => STAT_WORDS[key][Number(n) === 1 ? 0 : 1];

/* The homepage's third count is the feed's: how many posts members have shared. Until the first post it shows the
   cities the verified members work in, a real count from the same roster, so a network that is only new never opens
   on a zero that reads as empty. Revoked stamps keep their zero on purpose: there, zero is the good news. */
export const activityStat = (st) => (Number(st.posts) > 0 ? 'posts' : 'cities');
