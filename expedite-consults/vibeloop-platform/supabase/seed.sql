-- Seed Audience Pillars (Entertainment + Education/Skills + Creator Communities)
insert into public.hashtags (normalized_name, pillar) values
  ('comedy', 'entertainment'),
  ('music', 'entertainment'),
  ('cinematic', 'entertainment'),
  ('microlearning', 'education'),
  ('coding', 'education'),
  ('design', 'education'),
  ('culinary', 'education'),
  ('behindthescenes', 'communities'),
  ('filmmaking', 'communities'),
  ('indiebuilders', 'communities'),
  ('fitness', 'communities')
on conflict (normalized_name) do nothing;
