-- The trulinqid.com homepage's "Verified members" and their photos, at the owner's request (10 December 2026):
-- Tyler Shirakawa's and Noah Duran's photos are published, and Anthony Cohen joins the roster. He is shown there with
-- his photo as "Lawyer · BlackRock · Goldman Sachs", New York City, with nothing else public; his dates are the
-- earliest he is known to have been listed (4 December 2026). Scores are the engine's (server/lib/score.ts) on what
-- is known: verified, and five of the eight profile details (name, role, country, city, photo), 13 of 20.
-- Forward only and idempotent: nothing an existing database already holds is overwritten, and a photo or score set
-- since the seed is left alone. Anthony's invitation code is drawn when this runs, so it is written down nowhere.
insert into members (id, slug, name, first_name, headline, role, company, city, region, country, lat, lng, industry, bio, offers, looking, website, website_verified, founded, photo, verification_status, verified_on, referral_code, followers, following, joined_on, created_at)
values (md5('trulinq:member:anthony-cohen')::uuid, 'anthony-cohen', 'Anthony Cohen', 'Anthony', 'Lawyer · BlackRock · Goldman Sachs', 'Lawyer · BlackRock · Goldman Sachs', '', 'New York City', '', 'United States', 40.7128, -74.006, '', '', '', '', '', false, null, '/portraits/anthony-cohen', 'verified', '2026-12-04', upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)), 0, 0, '2026-12-04', '2026-12-04T12:00:00Z')
on conflict (slug) do nothing;
insert into member_scores (member_id, identity, profile, web, history, standing, total, source)
select id, 45, 13, 0, 0, 0, 619, 'seed' from members where slug = 'anthony-cohen'
on conflict (member_id) do nothing;

update members set photo = '/portraits/tyler-shirakawa' where slug = 'tyler-shirakawa' and photo is null;
update members set photo = '/portraits/noah-duran' where slug = 'noah-duran' and photo is null;
-- with his photo Noah's profile shows five of the eight details: 13 of 20 (Tyler's was already complete)
update member_scores s set profile = 13, total = 619
  from members m
 where m.id = s.member_id and m.slug = 'noah-duran' and s.source = 'seed' and s.profile = 3;
