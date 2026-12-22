export type ContentStatus = 'draft' | 'published' | 'archived';
export type AppRole = 'super_admin' | 'admin' | 'editor' | 'moderator' | 'viewer';
export type CommentStatus = 'pending' | 'approved' | 'rejected' | 'spam';
export type ContactStatus = 'new' | 'read' | 'replied' | 'archived';

export interface MilestoneItem {
  title: string;
  date: string;
  description: string;
}

export interface ProjectView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  lead: string | null;
  overview: string | null;
  ministry: string | null;
  category: string | null;
  status: string; // legacy progress status (Not Started / In Progress / Completed / Ongoing / On Hold)
  status_class: string | null;
  progress: number;
  start_date: string | null;
  completion_date: string | null;
  image: string | null; // legacy path or rewritten URL
  gallery: string | null; // JSON string array (legacy column preserved as text)
  video: string | null;
  map_embed: string | null;
  milestones: string | null; // JSON string of {title,date,description}[]
  views: number;
  content_status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface ProjectUpdateView {
  id: string;
  project_id: string;
  project_legacy_id?: number | null;
  project_title?: string;
  project_slug?: string;
  title: string;
  description: string | null;
  update_date: string;
}

export interface NewsView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  featured_image: string | null;
  category: string | null;
  ministry?: string | null;
  author_id: number | null;
  author_profile_id?: string | null;
  author_name?: string | null;
  author_img?: string | null;
  status: ContentStatus;
  content_status: ContentStatus;
  published_at: string | null;
  views: number;
  likes: number;
  created_at: string;
  updated_at: string;
}

export interface PressReleaseView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  content: string | null;
  release_date: string;
  featured_image: string | null;
  pdf_path: string | null;
  gallery: string | null;
  views: number;
  content_status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface CouncilMeetingView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  description: string | null;
  date: string;
  featured_image: string | null;
  pdf_path: string | null;
  video: string | null;
  gallery: string | null;
  views: number;
  content_status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface VisitationView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  description: string | null;
  visitation_date: string;
  location: string | null;
  featured_image: string | null;
  video_url: string | null;
  gallery: string | null;
  views: number;
  content_status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface GalleryItemView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  description: string | null;
  image_path: string;
  created_at: string;
}

export interface VideoView {
  id: string;
  legacy_id: number | null;
  slug: string;
  title: string;
  description: string | null;
  video_path: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  created_at: string;
}

export interface MinistryRow {
  id: string;
  legacy_id: number | null;
  slug: string;
  name: string;
  created_at: string;
}

export interface RoutineEventRow {
  id: string;
  slug?: string;
  routine_date: string;
  title: string;
  description: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  content_status?: ContentStatus;
  created_at?: string;
}

export interface WeeklyRecapRow {
  id: string;
  slug: string;
  title: string;
  recap_date: string;
  summary?: string | null;
  content?: string | null;
  featured_image?: string | null;
}

export interface ProfileRow {
  id: string;
  full_name: string | null;
  username: string | null;
  email: string | null;
  bio: string | null;
  profile_image: string | null;
  app_role: AppRole;
  is_active: boolean;
  created_at?: string;
}

export interface MediaAssetRow {
  id: string;
  legacy_path: string | null;
  original_filename: string | null;
  storage_bucket: string | null;
  storage_path: string | null;
  public_url: string | null;
  mime_type: string | null;
  byte_size: number | null;
  sha256_checksum: string | null;
  width: number | null;
  height: number | null;
}

export interface CommentView {
  id: string;
  article_id: string;
  name: string;
  email?: string;
  comment: string;
  status: CommentStatus;
  created_at: string;
}

export interface ContactMessageView {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: ContactStatus;
  admin_notes: string | null;
  created_at: string;
}

export interface AuditLogView {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string | null;
  created_at: string;
}

export interface SearchResultItem {
  entity_type: string;
  entity_id: string;
  slug: string;
  title: string;
  snippet: string | null;
  image_url: string | null;
  published_at: string | null;
  rank: number;
}

export interface GovernorProfileData {
  name: string;
  title: string;
  profile_image: string;
  biography: string;
  priorities: string;
}

export type KanoPageKey =
  | 'about-kano'
  | 'historical-background'
  | 'local-government-areas'
  | 'economy-and-investment'
  | 'culture-and-tourism';
