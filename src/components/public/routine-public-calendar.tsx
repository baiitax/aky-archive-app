'use client';

import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useRouter } from 'next/navigation';

export interface PublicCalendarEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
}

export function RoutinePublicCalendar({ initialDate, events }: { initialDate: string; events: PublicCalendarEvent[] }) {
  const router = useRouter();

  return (
    <div className="card mb-5">
      <div className="card-body">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          initialDate={initialDate}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay',
          }}
          events={events}
          dateClick={(info) => {
            router.push(`/governors-routine?date=${info.dateStr.slice(0, 10)}`);
          }}
          eventClick={(info) => {
            const d = info.event.start;
            const dateStr = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : initialDate;
            router.push(`/governors-routine?date=${dateStr}`);
          }}
          height="auto"
        />
      </div>
    </div>
  );
}
