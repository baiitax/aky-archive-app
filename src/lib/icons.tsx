// AUTO-VERIFIED icon map generated against installed react-icons exports.
// Non-brand icons come ONLY from react-icons/bi; brand marks ONLY from react-icons/fa6.
// Server Component compatible (pure SVG components, no client hooks needed).
import type { CSSProperties } from 'react';
import type { IconType } from 'react-icons';
import { BiAward, BiBarChartAlt2, BiBuilding, BiBuildings, BiCalendarEvent, BiCalendarX, BiCamera, BiCheck, BiCheckCircle, BiChevronDown, BiClipboard, BiCog, BiCompass, BiDesktop, BiDotsHorizontal, BiDotsHorizontalRounded, BiDownload, BiEnvelope, BiExpandAlt, BiFile, BiFilterAlt, BiFolderOpen, BiGridAlt, BiGroup, BiHourglass, BiImageAlt, BiInfoCircle, BiLayer, BiLeaf, BiLeftArrowAlt, BiMap, BiMapPin, BiMenu, BiMessageDetail, BiMessageRoundedDetail, BiMicrophone, BiMusic, BiNews, BiPalette, BiPhone, BiPlay, BiPlus, BiPowerOff, BiPrinter, BiRadioCircle, BiRightArrowAlt, BiRightArrowCircle, BiSearch, BiSearchAlt2, BiShield, BiShow, BiSolidBank, BiSolidCheckCircle, BiSolidDiamond, BiSolidFilePdf, BiSolidLandmark, BiSolidShield, BiSolidShow, BiSolidSpreadsheet, BiStore, BiTimeFive, BiTrash, BiTrophy, BiUpArrow, BiUser, BiUserCircle, BiVideo, BiX, BiXCircle } from 'react-icons/bi';
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaTwitter, FaWhatsapp, FaXTwitter } from 'react-icons/fa6';

const MAP: Record<string, IconType> = {
  "bi-arrow-left": BiLeftArrowAlt,
  "bi-arrow-right": BiRightArrowAlt,
  "bi-arrow-right-circle": BiRightArrowCircle,
  "bi-arrow-up-short": BiUpArrow,
  "bi-arrows-angle-expand": BiExpandAlt,
  "bi-award": BiAward,
  "bi-bank": BiSolidBank,
  "bi-binoculars": BiSearchAlt2,
  "bi-bricks": BiLayer,
  "bi-building": BiBuilding,
  "bi-calendar-event": BiCalendarEvent,
  "bi-calendar-x": BiCalendarX,
  "bi-camera": BiCamera,
  "bi-chat-left-text": BiMessageRoundedDetail,
  "bi-check": BiCheck,
  "bi-check-circle": BiCheckCircle,
  "bi-check-circle-fill": BiSolidCheckCircle,
  "bi-check2-circle": BiCheckCircle,
  "bi-chevron-down": BiChevronDown,
  "bi-clipboard-check-fill": BiClipboard,
  "bi-clock": BiTimeFive,
  "bi-compass": BiCompass,
  "bi-download": BiDownload,
  "bi-envelope": BiEnvelope,
  "bi-eye": BiShow,
  "bi-eye-fill": BiSolidShow,
  "bi-file-earmark-pdf-fill": BiSolidFilePdf,
  "bi-file-pdf": BiFile,
  "bi-flower1": BiLeaf,
  "bi-folder2-open": BiFolderOpen,
  "bi-funnel-fill": BiFilterAlt,
  "bi-gear-wide-connected": BiCog,
  "bi-gem": BiSolidDiamond,
  "bi-geo-alt": BiMap,
  "bi-geo-alt-fill": BiMapPin,
  "bi-hourglass-split": BiHourglass,
  "bi-info-circle": BiInfoCircle,
  "bi-kanban-fill": BiSolidSpreadsheet,
  "bi-landmark": BiSolidLandmark,
  "bi-laptop": BiDesktop,
  "bi-list": BiMenu,
  "bi-music-note-beamed": BiMusic,
  "bi-palette": BiPalette,
  "bi-people": BiGroup,
  "bi-person": BiUser,
  "bi-play-fill": BiPlay,
  "bi-plus": BiPlus,
  "bi-printer": BiPrinter,
  "bi-search": BiSearch,
  "bi-shield-check": BiShield,
  "bi-shield-shaded": BiSolidShield,
  "bi-shop": BiStore,
  "bi-telephone": BiPhone,
  "bi-three-dots": BiDotsHorizontal,
  "bi-trash": BiTrash,
  "bi-trophy": BiTrophy,
  "bi-x-circle-fill": BiXCircle,
  "bi-x-lg": BiX,
  "bi-facebook": FaFacebookF,
  "bi-instagram": FaInstagram,
  "bi-linkedin": FaLinkedinIn,
  "bi-twitter": FaTwitter,
  "bi-twitter-x": FaXTwitter,
  "bi-whatsapp": FaWhatsapp,
  "ti-building-arch": BiBuildings,
  "ti-chart-bar": BiBarChartAlt2,
  "ti-circle": BiRadioCircle,
  "ti-dots": BiDotsHorizontalRounded,
  "ti-eye": BiShow,
  "ti-gavel": BiSolidLandmark,
  "ti-layout-dashboard": BiGridAlt,
  "ti-map-pin": BiMapPin,
  "ti-menu-2": BiMenu,
  "ti-message-2": BiMessageDetail,
  "ti-microphone": BiMicrophone,
  "ti-news": BiNews,
  "ti-photo": BiImageAlt,
  "ti-power": BiPowerOff,
  "ti-search": BiSearch,
  "ti-settings": BiCog,
  "ti-trash": BiTrash,
  "ti-user": BiUser,
  "ti-user-circle": BiUserCircle,
  "ti-users": BiGroup,
  "ti-video": BiVideo,
  "ti-x": BiX,
};

export type LegacyIconName = keyof typeof MAP;

export const LEGACY_ICON_NAMES = Object.keys(MAP);

export interface LegacyIconProps {
  name: string;
  className?: string;
  size?: number | string;
  color?: string;
  style?: CSSProperties;
}

/**
 * Renders a verified react-icons SVG inside an inline-flex <i> wrapper (no bootstrap-icons font or .bi-* font classes).
 * Keeping <i> wrapper lets ported legacy main.css selectors like .navmenu a i, .scroll-top i, .read-more i apply unchanged.
 */
export function LegacyIcon({ name, className, size, color, style }: LegacyIconProps) {
  const Component = MAP[name];
  const classes = className ? `rbi ${className}` : 'rbi';
  if (!Component) {
    return <i className={classes} style={style} aria-hidden="true" />;
  }
  return (
    <i className={classes} style={style} aria-hidden="true">
      <Component size={size ?? '1em'} color={color} />
    </i>
  );
}

export function hasLegacyIcon(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(MAP, name);
}
