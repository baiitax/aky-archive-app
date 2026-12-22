/**
 * Hand-maintained Database types matching supabase/migrations/0001..0005.
 * Used with `Tables<'projects'>` etc. and exported for Supabase client typing helpers.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type AppRole = 'super_admin' | 'admin' | 'editor' | 'moderator' | 'viewer';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type CommentStatus = 'pending' | 'approved' | 'rejected' | 'spam';
export type ContactMessageStatus = 'new' | 'read' | 'replied' | 'archived';

type TableDef<R, I, U> = { Row: R; Insert: I; Update: U; Relationships: never[] };

export interface ProfilesRow {
  id: string; legacy_id: number | null; full_name: string | null; username: string | null;
  email: string | null; bio: string | null; profile_image: string | null;
  app_role: AppRole; is_active: boolean; created_at: string; updated_at: string;
}
export type ProfilesInsert = Partial<Omit<ProfilesRow, 'id'>> & { id: string };

export interface SiteSettingsRow {
  key: string; value: Json; updated_by: string | null; created_at: string; updated_at: string;
}

export interface MinistriesRow {
  id: string; legacy_id: number | null; name: string; slug: string; content_status: ContentStatus;
  deleted_at: string | null; created_at: string; updated_at: string; created_by: string | null; updated_by: string | null;
}

export interface ProjectsRow {
  id: string; legacy_id: number | null; slug: string; title: string; lead: string | null; overview: string | null;
  ministry: string | null; category: string | null; status: string; status_class: string | null; progress: number;
  start_date: string | null; completion_date: string | null; image: string | null; gallery: string | null;
  video: string | null; user_id: number | null; map_embed: string | null; milestones: string | null;
  views: number; content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface ProjectUpdatesRow {
  id: string; legacy_id: number | null; slug: string; project_id: string; title: string; description: string | null;
  update_date: string; content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface NewsArticlesRow {
  id: string; legacy_id: number | null; slug: string; title: string; excerpt: string | null; content: string | null;
  featured_image: string | null; category: string | null; ministry: string | null; author_id: number | null;
  author_profile_id: string | null; status: ContentStatus; content_status: ContentStatus; published_at: string | null;
  views: number; likes: number; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface PressReleasesRow {
  id: string; legacy_id: number | null; slug: string; title: string; content: string | null; release_date: string;
  featured_image: string | null; pdf_path: string | null; pdf_storage_path: string | null; pdf_filename: string | null;
  pdf_mime_type: string | null; sha256_checksum: string | null; download_count: number; gallery: string | null;
  views: number; ministry: string | null; content_status: ContentStatus; deleted_at: string | null;
  created_at: string; updated_at: string; created_by: string | null; updated_by: string | null;
}

export interface CouncilMeetingsRow {
  id: string; legacy_id: number | null; slug: string; title: string; description: string | null; date: string;
  featured_image: string | null; pdf_path: string | null; pdf_storage_path: string | null; pdf_filename: string | null;
  pdf_mime_type: string | null; pdf_byte_size: number | null; sha256_checksum: string | null;
  download_count: number; video: string | null; gallery: string | null; views: number;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface GovernorVisitationsRow {
  id: string; legacy_id: number | null; slug: string; title: string; description: string | null;
  visitation_date: string; location: string | null; featured_image: string | null; video_url: string | null;
  gallery: string | null; views: number; content_status: ContentStatus; deleted_at: string | null;
  created_at: string; updated_at: string; created_by: string | null; updated_by: string | null;
}

export interface GovernorsGalleryRow {
  id: string; legacy_id: number | null; slug: string; title: string; description: string | null;
  image_path: string; content_status: ContentStatus; deleted_at: string | null;
  created_at: string; updated_at: string; created_by: string | null; updated_by: string | null;
}

export interface VideoGalleryRow {
  id: string; legacy_id: number | null; slug: string; title: string; description: string | null;
  video_path: string | null; video_url: string | null; thumbnail_url: string | null;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface PageViewsRow {
  id: string; legacy_id: number | null; page_url: string; referrer_url: string | null;
  view_timestamp: string; ip_hash: string | null;
}

export interface PageVisitsRow {
  id: string; legacy_id: number | null; page_slug: string; visit_timestamp: string;
  referrer: string; ip_hash: string | null;
}

export interface CommentsRow {
  id: string; article_id: string; name: string; email: string; comment: string;
  status: CommentStatus; ip_hash: string | null; created_at: string; updated_at: string;
}

export interface ContactMessagesRow {
  id: string; name: string; email: string; subject: string; message: string;
  status: ContactMessageStatus; admin_notes: string | null; ip_hash: string | null;
  replied_at: string | null; created_at: string; updated_at: string;
}

export interface GovernorRoutineEventsRow {
  id: string; legacy_id: number | null; slug: string; routine_date: string; title: string;
  description: string | null; start_time: string | null; end_time: string | null; location: string | null;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface WeeklyRecapsRow {
  id: string; legacy_id: number | null; slug: string; title: string; recap_date: string;
  summary: string | null; content: string | null; featured_image: string | null;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface KanoInfoSectionsRow {
  id: string; legacy_id: number | null; slug: string; page_key: string; title: string; content: Json;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface GovernorProfileRow {
  id: string; legacy_id: number | null; slug: string; name: string; title: string;
  profile_image: string | null; biography: string | null; priorities: string | null;
  content_status: ContentStatus; deleted_at: string | null; created_at: string; updated_at: string;
  created_by: string | null; updated_by: string | null;
}

export interface MediaAssetsRow {
  id: string; legacy_path: string | null; original_filename: string | null; storage_bucket: string | null;
  storage_path: string | null; public_url: string | null; mime_type: string | null; byte_size: number | null;
  sha256_checksum: string | null; width: number | null; height: number | null; is_public: boolean;
  deleted_at: string | null; uploaded_by: string | null; created_by: string | null; created_at: string; updated_at: string;
}

export interface LegacyRedirectsRow {
  id: string; legacy_path: string; destination: string; status_code: number; created_at: string; updated_at: string;
}

export interface AuditLogsRow {
  id: string; actor_user_id: string | null; action: string; entity_type: string | null;
  entity_id: string | null; summary: string | null; metadata: Json; created_at: string;
}

type MakeInsert<R, RequiredKeys extends keyof R = never> = Pick<R, RequiredKeys> & Partial<Omit<R, RequiredKeys>>;

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<ProfilesRow, ProfilesInsert, Partial<ProfilesRow>>;
      site_settings: TableDef<SiteSettingsRow, MakeInsert<SiteSettingsRow, 'key'>, Partial<SiteSettingsRow>>;
      ministries: TableDef<MinistriesRow, MakeInsert<MinistriesRow, 'name' | 'slug'>, Partial<MinistriesRow>>;
      projects: TableDef<ProjectsRow, MakeInsert<ProjectsRow, 'title' | 'slug'>, Partial<ProjectsRow>>;
      project_updates: TableDef<ProjectUpdatesRow, MakeInsert<ProjectUpdatesRow, 'title' | 'slug' | 'project_id' | 'update_date'>, Partial<ProjectUpdatesRow>>;
      news_articles: TableDef<NewsArticlesRow, MakeInsert<NewsArticlesRow, 'title' | 'slug'>, Partial<NewsArticlesRow>>;
      press_releases: TableDef<PressReleasesRow, MakeInsert<PressReleasesRow, 'title' | 'slug' | 'release_date'>, Partial<PressReleasesRow>>;
      council_meetings: TableDef<CouncilMeetingsRow, MakeInsert<CouncilMeetingsRow, 'title' | 'slug' | 'date'>, Partial<CouncilMeetingsRow>>;
      governor_visitations: TableDef<GovernorVisitationsRow, MakeInsert<GovernorVisitationsRow, 'title' | 'slug' | 'visitation_date'>, Partial<GovernorVisitationsRow>>;
      governors_gallery: TableDef<GovernorsGalleryRow, MakeInsert<GovernorsGalleryRow, 'title' | 'slug' | 'image_path'>, Partial<GovernorsGalleryRow>>;
      video_gallery: TableDef<VideoGalleryRow, MakeInsert<VideoGalleryRow, 'title' | 'slug'>, Partial<VideoGalleryRow>>;
      page_views: TableDef<PageViewsRow, MakeInsert<PageViewsRow, 'page_url'>, Partial<PageViewsRow>>;
      page_visits: TableDef<PageVisitsRow, MakeInsert<PageVisitsRow, 'page_slug'>, Partial<PageVisitsRow>>;
      comments: TableDef<CommentsRow, MakeInsert<CommentsRow, 'article_id' | 'name' | 'email' | 'comment'>, Partial<CommentsRow>>;
      contact_messages: TableDef<ContactMessagesRow, MakeInsert<ContactMessagesRow, 'name' | 'email' | 'subject' | 'message'>, Partial<ContactMessagesRow>>;
      governor_routine_events: TableDef<GovernorRoutineEventsRow, MakeInsert<GovernorRoutineEventsRow, 'slug' | 'routine_date' | 'title'>, Partial<GovernorRoutineEventsRow>>;
      weekly_recaps: TableDef<WeeklyRecapsRow, MakeInsert<WeeklyRecapsRow, 'slug' | 'title' | 'recap_date'>, Partial<WeeklyRecapsRow>>;
      kano_info_sections: TableDef<KanoInfoSectionsRow, MakeInsert<KanoInfoSectionsRow, 'slug' | 'page_key' | 'title'>, Partial<KanoInfoSectionsRow>>;
      governor_profile: TableDef<GovernorProfileRow, MakeInsert<GovernorProfileRow, 'slug' | 'name' | 'title'>, Partial<GovernorProfileRow>>;
      media_assets: TableDef<MediaAssetsRow, MakeInsert<MediaAssetsRow, 'original_filename'>, Partial<MediaAssetsRow>>;
      legacy_redirects: TableDef<LegacyRedirectsRow, MakeInsert<LegacyRedirectsRow, 'legacy_path' | 'destination'>, Partial<LegacyRedirectsRow>>;
      audit_logs: TableDef<AuditLogsRow, MakeInsert<AuditLogsRow, 'action'>, Partial<AuditLogsRow>>;
    };
    Views: Record<string, never>;
    Functions: {
      search_archive: {
        Args: { q: string; module_filter?: string | null; max_results?: number; offset_rows?: number };
        Returns: {
          entity_type: string; entity_id: string; slug: string; title: string; snippet: string | null;
          image_url: string | null; published_at: string | null; rank: number;
        }[];
      };
      increment_archive_view: { Args: { target_table: string; target_id: string }; Returns: undefined };
      increment_document_download: { Args: { doc_id: string; kind?: string }; Returns: undefined };
      increment_news_like: { Args: { target_id: string }; Returns: number };
    };
    Enums: {
      app_role: AppRole;
      content_status: ContentStatus;
      comment_status: CommentStatus;
      contact_message_status: ContactMessageStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
