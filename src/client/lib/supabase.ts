import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ylzmwgaaavlcbnqyetew.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlsem13Z2FhYXZsY2JucXlldGV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc1MTkyODEsImV4cCI6MjEwMzA5NTI4MX0.DwQW14BeZ8BAuaCwWo4YZHTbFApzqcXTQWVjBRdEE6g';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
