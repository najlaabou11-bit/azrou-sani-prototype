import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://pzsexhderflbijwohjsy.supabase.co";

const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB6c2V4aGRlcmZsYmlqd29oanN5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5NjY1MDEsImV4cCI6MjA3OTU0MjUwMX0.wgHwnwhBdb-gkBdO7eTEBvdDfKxmlnOdJrztf4W8j6k";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

