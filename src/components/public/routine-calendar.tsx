'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import type { DatesSetArg, EventClickArg } from '@fullcalendar/core';
import { LuMapPin, LuDownload, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { addDaysToIso, formatLongDate, formatTime12h, todayIsoUtc } from '@/lib/text';

export interface RoutineEventItem {
  id: string;
  slug?: string;
  routine_date: string;
  title: string;
  description: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
}

function to12h(t?: string | null): string | null {
  if (!t) return null;
  const cleaned = t.slice(0, 8);
  return formatTime12h(cleaned) || cleaned;
}

function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function buildIcs(events: RoutineEventItem[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AKY Archive//Governor Routine//EN',
    'CALSCALE:GREGORIAN',
  ];
  for (const e of events) {
    const datePart = e.routine_date.slice(0, 10).replace(/-/g, '');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${icsEscape(e.id)}@akyarchive`);
    if (e.start_time && /^\d{2}:\d{2}/.test(e.start_time)) {
      const [sh, sm] = e.start_time.split(':').map(Number);
      lines.push(`DTSTART:${datePart}T${pad(sh)}${pad(sm)}00`);
      if (e.end_time && /^\d{2}:\d{2}/.test(e.end_time)) {
        const [eh, em] = e.end_time.split(':').map(Number);
        lines.push(`DTEND:${datePart}T${pad(eh)}${pad(em)}00`);
      }
    } else {
      lines.push(`DTSTART;VALUE=DATE:${datePart}`);
    }
    lines.push(`SUMMARY:${icsEscape(e.title)}`);
    if (e.location) lines.push(`LOCATION:${icsEscape(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${icsEscape(e.description)}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function RoutineCalendar({
  events,
  initialDate,
}: {
  events: RoutineEventItem[];
  initialDate: string;
}) {
  const calRef = useRef<FullCalendar | null>(null);
  const [selectedDate, setSelectedDate] = useState(initialDate || todayIsoUtc());
  const [agendaSelected, setAgendaSelected] = useState<RoutineEventItem | null>(null);

  const selectedDateRef = useRef(selectedDate);
  useEffect(() => {
    selectedDateRef.current = selectedDate;
  }, [selectedDate]);

  const syncUrl = (iso: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set('date', iso);
    const nextSearch = params.toString();
    const nextUrl = nextSearch ? `${window.location.pathname}?${nextSearch}` : window.location.pathname;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
    window.dispatchEvent(new CustomEvent('aky:routine-date-sync', { detail: { date: iso } }));
  };

  // Initial mount + browser back/forward (popstate) sync FullCalendar date & agenda day from URL ?date=
  useEffect(() => {
    const applyFromUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const d = sp.get('date') || '';
      const iso = /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : (initialDate || todayIsoUtc()).slice(0, 10);
      setSelectedDate(iso);
      selectedDateRef.current = iso;
      const api = calRef.current?.getApi();
      if (api) api.gotoDate(iso);
    };
    applyFromUrl();
    window.addEventListener('popstate', applyFromUrl);
    return () => window.removeEventListener('popstate', applyFromUrl);
  }, [initialDate]);

  // Agenda (listMonth) is the default view on mobile screens (<768px)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = (matches: boolean) => {
      calRef.current?.getApi()?.changeView(matches ? 'listMonth' : 'dayGridMonth');
    };
    apply(mq.matches);
    const listener = (ev: MediaQueryListEvent) => apply(ev.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const fcEvents = useMemo(() => {
    return events.map((e) => {
      const start = e.start_time && /^\d{2}:\d{2}/.test(e.start_time) ? `${e.routine_date.slice(0, 10)}T${e.start_time.slice(0, 5)}` : e.routine_date.slice(0, 10);
      const end = e.end_time && /^\d{2}:\d{2}/.test(e.end_time) ? `${e.routine_date.slice(0, 10)}T${e.end_time.slice(0, 5)}` : undefined;
      return {
        id: e.id,
        title: e.title,
        start,
        end,
        allDay: !e.start_time,
        extendedProps: { item: e },
      };
    });
  }, [events]);

  const dayEvents = useMemo(() => {
    return events
      .filter((e) => e.routine_date.slice(0, 10) === selectedDate.slice(0, 10))
      .sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')));
  }, [events, selectedDate]);

  const downloadIcs = () => {
    if (events.length === 0) return;
    const blob = new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'governor-routine.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const goDay = (offset: number) => {
    const iso = addDaysToIso(selectedDate.slice(0, 10), offset);
    setSelectedDate(iso);
    calRef.current?.getApi()?.gotoDate(iso);
    syncUrl(iso);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted tabular">
          <span className="font-semibold text-ink">{events.length}</span> scheduled {events.length === 1 ? 'engagement' : 'engagements'} published
        </p>
        {events.length > 0 ? (
          <button type="button" onClick={downloadIcs} className="btn-secondary text-xs">
            <LuDownload className="h-4 w-4 text-brand" /> Download Calendar (.ics)
          </button>
        ) : null}
      </div>

      <div className="rounded-2xl border border-line bg-surface p-3 sm:p-6">
        <div className="aky-calendar">
          <FullCalendar
            ref={calRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin]}
            initialView="dayGridMonth"
            initialDate={initialDate || todayIsoUtc()}
            events={fcEvents}
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,listMonth',
            }}
            buttonText={{ month: 'Month', week: 'Week', list: 'Agenda', today: 'Today' }}
            height="auto"
            contentHeight="auto"
            dayMaxEvents={3}
            dateClick={(info) => {
              const iso = info.dateStr.slice(0, 10);
              setSelectedDate(iso);
              syncUrl(iso);
            }}
            eventClick={(info: EventClickArg) => {
              const item = info.event.extendedProps.item as RoutineEventItem;
              setSelectedDate(item.routine_date.slice(0, 10));
              setAgendaSelected(item);
              syncUrl(item.routine_date.slice(0, 10));
            }}
            datesSet={(arg: DatesSetArg) => {
              const cs = arg.view.currentStart;
              const viewIso = `${cs.getFullYear()}-${pad(cs.getMonth() + 1)}-${pad(cs.getDate())}`;
              const cur = selectedDateRef.current.slice(0, 10);
              const rangeStart = arg.startStr.slice(0, 10);
              const rangeEnd = arg.endStr.slice(0, 10);
              const iso = cur >= rangeStart && cur <= rangeEnd ? cur : viewIso;
              const params = new URLSearchParams(window.location.search);
              if (params.get('date') !== iso) {
                params.set('date', iso);
                window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params.toString()}`);
              }
            }}
            noEventsText="No engagements scheduled in this period."
          />
        </div>
      </div>

      {/* Day / selected engagement panel */}
      <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8" aria-labelledby="day-agenda-h">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <h2 id="day-agenda-h" className="font-serif text-2xl font-semibold text-ink">
            Agenda · {formatLongDate(selectedDate)}
          </h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => goDay(-1)} className="btn-secondary !min-h-[44px] !min-w-[44px] !px-2.5" aria-label="Previous day">
              <LuChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => goDay(1)} className="btn-secondary !min-h-[44px] !min-w-[44px] !px-2.5" aria-label="Next day">
              <LuChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {dayEvents.length === 0 ? (
          <p className="mt-5 text-sm text-muted">
            {events.length === 0
              ? 'The governor’s public routine schedule currently has 0 published engagements.'
              : 'No engagements are recorded for this date.'}
          </p>
        ) : (
          <ul className="mt-5 space-y-4">
            {dayEvents.map((e) => (
              <li
                key={e.id}
                className={`rounded-xl border p-4 ${agendaSelected?.id === e.id ? 'border-brand bg-brand-tint/30' : 'border-line bg-surface-muted'}`}
              >
                <p className="font-mono text-xs font-semibold text-brand">
                  {to12h(e.start_time) ? `${to12h(e.start_time)}${e.end_time ? ` – ${to12h(e.end_time)}` : ''}` : 'All day'}
                </p>
                <h3 className="mt-1 font-serif text-lg font-semibold text-ink">{e.title}</h3>
                {e.location ? <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><LuMapPin className="h-3.5 w-3.5" /> {e.location}</p> : null}
                {e.description ? <p className="mt-2 text-sm leading-relaxed text-muted whitespace-pre-line">{e.description}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
