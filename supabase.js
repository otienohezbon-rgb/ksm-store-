import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Will be null if env vars not set yet — app falls back to Google Sheets
export const supabase =
  supabaseUrl && supabaseKey && !supabaseUrl.includes('YOUR_PROJECT')
    ? createClient(supabaseUrl, supabaseKey)
    : null
