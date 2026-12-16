CREATE OR REPLACE FUNCTION public.track_affiliate_event(_slug text, _event text, _visitor text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF _event NOT IN ('visit','add_to_cart') THEN RETURN false; END IF;
  SELECT id INTO _id FROM affiliates WHERE slug = lower(_slug) AND active;
  IF _id IS NULL THEN RETURN false; END IF;
  IF _visitor IS NOT NULL AND length(_visitor) > 64 THEN _visitor := NULL; END IF;
  -- Count every affiliate-link landing. Only repeated cart actions are deduped.
  IF _event = 'add_to_cart' AND _visitor IS NOT NULL AND EXISTS (
    SELECT 1 FROM affiliate_events
    WHERE affiliate_id=_id AND event_type=_event AND visitor_id=_visitor
      AND created_at > now() - interval '30 minutes'
  ) THEN RETURN true; END IF;
  INSERT INTO affiliate_events(affiliate_id, event_type, visitor_id) VALUES (_id, _event, _visitor);
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.track_affiliate_event(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_affiliate_event(text,text,text) TO anon, authenticated;