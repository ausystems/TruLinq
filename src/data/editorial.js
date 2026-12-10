/* Editorial choices: which real member appears where on the pages, and which sentences are quoted from their own
   public profiles. Quotes are exact excerpts of each member's bio. */
export const FEATURED = {
  /* the four members with published photos lead wherever the site previews people, Tyler Shirakawa first: he is
     the main one (the owner, 10 December 2026) */
  hero: 'tyler-shirakawa',
  world: ['tyler-shirakawa', 'noah-duran', 'anthony-cohen', 'ahmad-khalid'],
  score: 'tyler-shirakawa',
  auth: ['tyler-shirakawa', 'noah-duran', 'anthony-cohen'],
  /* the app concept: whose profile its home screen opens on, and who the discover screen lists */
  app: { home: 'tyler-shirakawa', discover: ['tyler-shirakawa', 'noah-duran', 'anthony-cohen', 'ahmad-khalid', 'preston-sinenci-jr'] }
};

export const QUOTES = [
  { member: 'ahmad-khalid', text: 'Web development and digital marketing: websites built to bring in customers, and the SEO and paid campaigns that keep them coming.' },
  { member: 'makalea-medeiros', text: 'I’m here to surround myself with high-level thinkers, learn from people who have already achieved what I’m pursuing, and turn that knowledge into action.' },
  { member: 'david', text: 'My mission is to connect buyers to sellers and vice versa.' }
];
