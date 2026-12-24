CREATE OR REPLACE FUNCTION public.get_bestseller_variants(_limit integer DEFAULT 12)
RETURNS TABLE(product_id uuid, variant_id uuid, sold bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT oi.product_id, oi.variant_id, SUM(oi.quantity)::bigint AS sold
 FROM public.order_items oi
 JOIN public.orders o ON o.id = oi.order_id
 JOIN public.products p ON p.id = oi.product_id
 JOIN public.product_variants v ON v.id = oi.variant_id AND v.product_id = oi.product_id
 WHERE p.active = true AND oi.quantity > 0
 AND o.payment_status IN ('pending', 'paid') AND o.fulfillment_status <> 'cancelled'
 GROUP BY oi.product_id, oi.variant_id
 ORDER BY sold DESC, oi.product_id, oi.variant_id
 LIMIT LEAST(GREATEST(COALESCE(_limit, 12), 0), 50);
$$;
REVOKE ALL ON FUNCTION public.get_bestseller_variants(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bestseller_variants(integer) TO anon, authenticated, service_role;