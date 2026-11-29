-- Teammate display names: show real people (not only CEO/DA1 labels).
-- role_key stays the auth/RLS key. CEO edits display_name via Team & access.
-- Person names that were parked in job_title move into display_name;
-- job_title becomes the role title again.

UPDATE public.team_roles
SET
  display_name = 'Your name (CEO)',
  job_title = 'Developer & CEO'
WHERE role_key = 'ceo'
  AND display_name IN ('CEO / Dev', 'CEO', 'ceo');

UPDATE public.team_roles
SET
  display_name = CASE
    WHEN nullif(trim(job_title), '') IS NOT NULL
      AND job_title !~* '^(data analyst|developer|ceo|cfo|health|safety|social)'
      THEN trim(job_title)
    ELSE 'Teammate (DA1)'
  END,
  job_title = 'Data Analyst'
WHERE role_key = 'da1'
  AND display_name IN ('Analyst 1', 'DA1', 'da1', 'Data Analyst 1');

UPDATE public.team_roles
SET
  display_name = CASE
    WHEN nullif(trim(job_title), '') IS NOT NULL
      AND job_title !~* '^(data analyst|developer|ceo|cfo|health|safety|social)'
      THEN trim(job_title)
    ELSE 'Teammate (DA2)'
  END,
  job_title = 'Data Analyst'
WHERE role_key = 'da2'
  AND display_name IN ('Analyst 2', 'DA2', 'da2', 'Data Analyst 2');

UPDATE public.team_roles
SET
  display_name = CASE
    WHEN nullif(trim(job_title), '') IS NOT NULL
      AND job_title !~* '^(data analyst|developer|ceo|cfo|health|safety|social)'
      THEN trim(job_title)
    ELSE 'Teammate (Safety)'
  END,
  job_title = 'Health & Safety'
WHERE role_key = 'safety'
  AND display_name IN ('Safety Lead', 'Safety', 'safety', 'Health & Safety');

UPDATE public.team_roles
SET
  display_name = CASE
    WHEN nullif(trim(job_title), '') IS NOT NULL
      AND job_title !~* '^(data analyst|developer|ceo|cfo|health|safety|social|cfo / vp)'
      THEN trim(job_title)
    ELSE 'Teammate (CFO)'
  END,
  job_title = 'CFO / VP'
WHERE role_key = 'cfo'
  AND display_name IN ('CFO / VP', 'CFO', 'cfo', 'VP');

-- Social has no admin login; keep soft placeholders ordered by id.
WITH social AS (
  SELECT
    id,
    row_number() OVER (ORDER BY id) AS n
  FROM public.team_roles
  WHERE role_key = 'social'
)
UPDATE public.team_roles t
SET
  display_name = 'Social teammate ' || s.n::text,
  job_title = 'Social media (no admin)'
FROM social s
WHERE t.id = s.id
  AND t.display_name IN ('Social 1', 'Social 2', 'Social', 'social');
