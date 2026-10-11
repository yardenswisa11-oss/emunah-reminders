ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS signup_source text;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, first_name, last_name, gender, signup_source)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    NEW.raw_user_meta_data ->> 'gender',
    left(NEW.raw_user_meta_data ->> 'signup_source', 200)
  );
  RETURN NEW;
END;
$function$;