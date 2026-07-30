import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Surface a clear error in the console/UI instead of a cryptic client failure
  console.error(
    'Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY ' +
      '(see .env.example) locally, and in your Netlify site settings for production.'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const SCREENSHOT_BUCKET = 'violation-screenshots'
