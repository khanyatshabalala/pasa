-- Retire individual mark capture and school-performance ranking.
-- Report-card records and stored PDF files are intentionally preserved.
-- The old mark data is archived rather than deleted, with access policies removed.

DROP FUNCTION IF EXISTS public.recalculate_school_performance(uuid);
DROP INDEX IF EXISTS public.idx_schools_perf;

ALTER TABLE public.schools
  DROP COLUMN IF EXISTS performance_avg,
  DROP COLUMN IF EXISTS performance_rank_district,
  DROP COLUMN IF EXISTS performance_rank_province,
  DROP COLUMN IF EXISTS performance_rank_national;

ALTER TABLE IF EXISTS public.marks RENAME TO marks_legacy;
ALTER TABLE IF EXISTS public.subjects RENAME TO subjects_legacy;
DROP INDEX IF EXISTS public.idx_marks_learner;

-- Keep archived records out of the application-facing API and Supabase client access.
DROP POLICY IF EXISTS "Parents view child marks" ON public.marks_legacy;
DROP POLICY IF EXISTS "Staff view school marks" ON public.marks_legacy;
DROP POLICY IF EXISTS "Staff insert marks" ON public.marks_legacy;
DROP POLICY IF EXISTS "Staff update marks" ON public.marks_legacy;
DROP POLICY IF EXISTS "Anyone can view subjects" ON public.subjects_legacy;
COMMENT ON TABLE public.marks_legacy IS 'Archived legacy mark entries; not part of the PASA application.';
COMMENT ON TABLE public.subjects_legacy IS 'Archived legacy subject lookup; not part of the PASA application.';

-- Retarget existing report-card alerts created by the retired notification category.
UPDATE public.notifications
SET category = 'report_card', link = '/app/report-cards'
WHERE category = 'marks' OR link = '/app/marks';

-- Keep report-card upload notifications, using the report-card category and route.
CREATE OR REPLACE FUNCTION public.trg_report_card_notify()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _learner_name text;
  _school_name text;
BEGIN
  SELECT l.first_name || ' ' || l.last_name, s.name
  INTO _learner_name, _school_name
  FROM public.learners l
  JOIN public.schools s ON s.id = l.school_id
  WHERE l.id = NEW.learner_id;

  INSERT INTO public.notifications (user_id, title, body, category, link)
  SELECT pl.parent_user_id,
    '📄 Report card available: ' || _learner_name,
    _school_name || ' has uploaded ' || _learner_name || '''s Term ' || NEW.term
      || ' ' || NEW.academic_year || ' report card.',
    'report_card',
    '/app/report-cards'
  FROM public.parent_links pl
  WHERE pl.learner_id = NEW.learner_id;

  RETURN NEW;
END;
$$;
