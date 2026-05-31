export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      videos: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          terabox_file_id: string;
          thumbnail_url: string | null;
          duration: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          terabox_file_id: string;
          thumbnail_url?: string | null;
          duration?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          terabox_file_id?: string;
          thumbnail_url?: string | null;
          duration?: number | null;
          created_at?: string;
        };
      };
      photos: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          caption: string | null;
          votes: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          storage_path: string;
          caption?: string | null;
          votes?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          storage_path?: string;
          caption?: string | null;
          votes?: number;
          created_at?: string;
        };
      };
    };
  };
}

export type Video = Database["public"]["Tables"]["videos"]["Row"];
export type Photo = Database["public"]["Tables"]["photos"]["Row"];
