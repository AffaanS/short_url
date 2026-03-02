-- Seed 3 sample links (run after 001_init.sql)
INSERT INTO links (slug, url) VALUES
  ('abc', 'https://example.com/page-a'),
  ('def', 'https://example.com/page-b'),
  ('ghi', 'https://example.com/page-c')
ON CONFLICT (slug) DO NOTHING;
