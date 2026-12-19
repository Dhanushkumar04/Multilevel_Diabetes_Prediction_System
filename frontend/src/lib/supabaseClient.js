import { createClient } from '@supabase/supabase-js'

// In production, these should be environment variables.
// For now, these are placeholders so the app compiles without crashing.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
