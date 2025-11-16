// js/supabase.js
const SUPABASE_URL = 'https://szichwurvlmbghiejxot.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6aWNod3VydmxtYmdoaWVqeG90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMyMTE5NjIsImV4cCI6MjA3ODc4Nzk2Mn0.sASwtmal5ZU_f1jba2umuNewsz4oYrZhoakGI_554vE';

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);