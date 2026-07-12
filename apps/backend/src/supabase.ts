import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import ws from "ws";

// Polyfill global WebSocket for Node.js 20 and below
(global as any).WebSocket = ws;

dotenv.config({ path: path.join(__dirname, "../.env") });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase URL and Key are required in environment variables.");
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  }
});
