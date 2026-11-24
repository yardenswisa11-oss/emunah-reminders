import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  // Retired: the shop now verifies identity and consent through its club flow.
  return new Response(JSON.stringify({ error: 'יש להצטרף למועדון באמצעות אימות המייל', path: '/club' }), {
    status: 410, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
