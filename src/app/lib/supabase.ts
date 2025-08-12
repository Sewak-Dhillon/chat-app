import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          full_name: string | null
          avatar_url: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          full_name?: string | null
          avatar_url?: string | null
          status?: string
        }
        Update: {
          username?: string
          full_name?: string | null
          avatar_url?: string | null
          status?: string
        }
      }
      chats: {
        Row: {
          id: string
          name: string | null
          description: string | null
          is_group: boolean
          avatar_url: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
      }
      messages: {
        Row: {
          id: string
          chat_id: string
          sender_id: string
          content: string | null
          message_type: string
          media_url: string | null
          media_type: string | null
          file_name: string | null
          file_size: number | null
          reply_to: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          chat_id: string
          sender_id: string
          content?: string | null
          message_type?: string
          media_url?: string | null
          media_type?: string | null
          file_name?: string | null
          file_size?: number | null
          reply_to?: string | null
        }
      }
    }
  }
}
