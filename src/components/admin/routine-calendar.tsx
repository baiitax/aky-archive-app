'use client';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import { useRouter } from 'next/navigation';

export function RoutineCalendar({
  events,
  canEdit,
}: {
  events: { id: string; title: string; start: string; url?: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const fcEvents = events.map((e) => ({ id: e.id, title: e.title, start: e.start, allDay: true }));
  return (
    <FullCalendar
      plugins={[dayGridPlugin]}
      initialView="dayGridMonth"
      headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
      height="auto"
      events={fcEvents}
      eventClick={(info) => {
        info.jsEvent.preventDefault();
        if (canEdit) router.push(`/admin/routine/${encodeURIComponent(info.event.id)}/edit`);
      }}
    />
  );
}
