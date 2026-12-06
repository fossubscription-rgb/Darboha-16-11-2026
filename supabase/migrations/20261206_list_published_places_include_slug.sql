-- Marketing list RPC: include slug + updatedAt so public URLs stay shareable.
CREATE OR REPLACE FUNCTION public.list_published_places()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'slug', p.slug,
        'nameEn', p.name_en,
        'nameAr', p.name_ar,
        'summaryEn', p.summary_en,
        'summaryAr', p.summary_ar,
        'region', p.region,
        'difficulty', p.difficulty,
        'seasonFrom', p.season_from,
        'seasonTo', p.season_to,
        'distanceKm', p.distance_km,
        'durationText', p.duration_text,
        'photos', coalesce(p.photos, '[]'::jsonb),
        'updatedAt', p.updated_at
      )
      order by p.updated_at desc
    ),
    '[]'::jsonb
  )
  from public.places p
  where p.status = 'published';
$function$;

GRANT EXECUTE ON FUNCTION public.list_published_places() TO anon, authenticated, service_role;
