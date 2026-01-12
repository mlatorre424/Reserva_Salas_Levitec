import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";
import esLocale from "@fullcalendar/core/locales/es";
import type { EventInput } from "@fullcalendar/core";
import type { EventClickArg } from "fullcalendar/index.js";

interface Props {
  onDayClick?: (slotInfo: { date: Date; dateStr: string }) => void; // click en día vacío
  eventClick?: (info: EventClickArg) => void; // click en evento
  events?: EventInput[]; // lista de eventos
}

const CalendarComponent = ({ onDayClick, eventClick, events = [] }: Props) => {
  return (
    <FullCalendar
      plugins={[dayGridPlugin, interactionPlugin]}
      initialView="dayGridMonth"
      locale={esLocale}
      headerToolbar={{
        left: "prev,next today",
        center: "title",
        right: "dayGridMonth",
      }}
      events={events}
      dateClick={(info) => {
        onDayClick && onDayClick({ date: info.date, dateStr: info.dateStr });
      }}
      eventClick={eventClick}
      // Clase condicional según si hay eventos ese día
      dayCellClassNames={(arg) => {
        const hasEvent = events.some((e) => {
          if (!e.start) return false;
          // @ts-ignore
          const eventDate = new Date(e.start);
          return eventDate.toDateString() === arg.date.toDateString();
        });
        return hasEvent ? ["fc-has-event"] : ["fc-no-event"];
      }}
      eventContent={(arg) => {
        const { event } = arg;
        const sala = event.extendedProps.sala;
        const hora_inicio = event.extendedProps.hora_inicio;
        const hora_fin = event.extendedProps.hora_fin;

        return {
          html: `
        <div style="font-size: 12px;">
        <strong>Sala: ${sala}</strong><br/>
          <span>${event.title}</span><br/>
          <span>${hora_inicio} - ${hora_fin}</span><br/>
      
          
        </div>
      `,
        };
      }}
    />
  );
};

export default CalendarComponent;
