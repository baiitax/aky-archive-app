import type { AppRole, ContentStatus, ContactStatus, CommentStatus } from '@/lib/models';

// Verbatim $categories array from `admin/App/add-project.php`
export const PROJECT_CATEGORIES: readonly string[] = [
  'Infrastructure',
  'Health',
  'Education',
  'Economy',
  'Agriculture',
  'Environment',
  'Civil Service',
  'Human Development',
];

// Verbatim <option> values/order from `admin/App/add-project.php` Status select
export const PROJECT_STATUS_OPTIONS = ['Not Started', 'In Progress', 'On Hold', 'Completed'] as const;

/** Exact `getStatusClass($status)` match expression from `project_actions.php`. */
export function getLegacyStatusClass(status: string | null | undefined): string {
  switch (status) {
    case 'Completed':
      return 'bg-success';
    case 'In Progress':
    case 'Ongoing':
      return 'bg-primary';
    case 'On Hold':
      return 'bg-warning';
    default:
      return 'bg-secondary';
  }
}

// Verbatim from `add-news.php` / `edit-news.php` Status select
export const NEWS_STATUS_OPTIONS: readonly { value: ContentStatus; label: string }[] = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
];

export const CONTENT_STATUS_OPTIONS: readonly { value: ContentStatus; label: string }[] = NEWS_STATUS_OPTIONS;

export const APP_ROLES_LIST: readonly AppRole[] = ['super_admin', 'admin', 'editor', 'moderator', 'viewer'];

export const APP_ROLE_OPTIONS: readonly { value: AppRole; label: string }[] = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'moderator', label: 'Moderator' },
  { value: 'viewer', label: 'Viewer' },
];

// Verbatim from `add-user.php` Status select (`Active` selected, `Inactive`)
export const USER_STATUS_OPTIONS = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
] as const;

export const COMMENT_STATUS_OPTIONS: readonly { value: CommentStatus; label: string }[] = [
  { value: 'pending', label: 'pending' },
  { value: 'approved', label: 'approved' },
  { value: 'rejected', label: 'rejected' },
  { value: 'spam', label: 'spam' },
];

// Exact Postgres `contact_message_status` enum values (legacy 'unread' maps to 'new')
export const CONTACT_STATUS_OPTIONS: readonly { value: ContactStatus; label: string }[] = [
  { value: 'new', label: 'new' },
  { value: 'read', label: 'read' },
  { value: 'replied', label: 'replied' },
  { value: 'archived', label: 'archived' },
];

// Verbatim titles/descriptions from `admin/App/analytics.php` (6 cards)
export const ANALYTICS_CARDS = [
  {
    id: 'page-visits',
    icon: 'ti ti-chart-bar',
    title: 'Page visits logged',
    description: 'Analyze page traffic and popular content across the website.',
  },
  {
    id: 'projects',
    icon: 'ti ti-building-arch',
    title: 'Projects Analytics',
    description: 'Insights into project views, status, and categories.',
  },
  {
    id: 'news',
    icon: 'ti ti-news',
    title: 'News Analytics',
    description: 'Track news article performance and engagement.',
  },
  {
    id: 'council-meetings',
    icon: 'ti ti-gavel',
    title: 'Council Meetings',
    description: 'View statistics on council meetings and their engagement.',
  },
  {
    id: 'press-releases',
    icon: 'ti ti-microphone',
    title: 'Press Releases',
    description: 'Analyze the reach and impact of official press releases.',
  },
  {
    id: 'governor-visitations',
    icon: 'ti ti-photo',
    title: "Governor's Visitations",
    description: "Track engagement with the governor's visitation records.",
  },
] as const;

// Verbatim project confirm() strings from legacy admin list pages
export const DELETE_CONFIRM_TEXT = {
  projects: 'Are you sure you want to delete this project?',
  news: 'Are you sure you want to delete this article?',
  pressReleases: 'Are you sure you want to delete this press release?',
  councilMeetings: 'Are you sure you want to delete this meeting?',
  governorVisitations: 'Are you sure you want to delete this visitation? This action cannot be undone.',
  gallery: 'Are you sure you want to delete this image?',
  videos: 'Are you sure you want to delete this video?',
  users: 'Are you sure you want to delete this user? This action cannot be undone.',
} as const;

// Verbatim success strings from `admin/App/actions/*.php`
export const SUCCESS_MESSAGES = {
  projectCreated: 'Project added successfully.',
  projectUpdated: 'Project updated successfully.',
  projectDeleted: 'Project deleted successfully.',
  articleCreated: 'Article created successfully.',
  articleUpdated: 'Article updated successfully.',
  articleDeleted: 'Article deleted successfully.',
  pressCreated: 'Press Release created successfully.',
  pressUpdated: 'Press Release updated successfully.',
  pressDeleted: 'Press Release deleted successfully.',
  meetingCreated: 'Council Meeting created successfully.',
  meetingUpdated: 'Council Meeting updated successfully.',
  meetingDeleted: 'Council Meeting deleted successfully.',
  visitationAdded: 'Visitation added successfully.',
  visitationUpdated: 'Visitation updated successfully.',
  visitationDeleted: 'Visitation deleted successfully.',
  galleryItemUpdated: 'Gallery item updated successfully.',
  galleryImageDeleted: 'Image deleted successfully.',
  videoUploaded: 'Video(s) uploaded successfully.',
  videoDeleted: 'Video deleted successfully.',
  routineCreated: 'Routine entry created successfully.',
  routineUpdated: 'Routine entry updated successfully.',
  routineDeleted: 'Routine entry deleted successfully.',
  userCreated: 'User created successfully.',
  userUpdated: 'User updated successfully.',
  userDeleted: 'User deleted successfully.',
  profileUpdated: 'Profile updated successfully.',
} as const;
