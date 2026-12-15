-- Passages that got the copy desk's "learning" fallback (the tagging call failed) were cached as if
-- a model had tagged them. Mark them so the next reader's copy desk tags them properly.
UPDATE passages SET tagged_by = 'fallback'
WHERE ideas = ARRAY['learning']::text[] AND tagged_at >= '2026-12-15';
