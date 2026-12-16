const pad = value => String(value).padStart(2, '0');

export const getDateInputValue = (date = new Date()) => (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
);

export const getAppointmentDateMax = (today = new Date()) => {
    const monthIndex = today.getMonth() + 3;
    const year = today.getFullYear() + Math.floor(monthIndex / 12);
    const month = monthIndex % 12;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const day = Math.min(today.getDate(), lastDay);
    return `${year}-${pad(month + 1)}-${pad(day)}`;
};

export const isAppointmentDateTooFar = (value, today = new Date()) => (
    Boolean(value) && value > getAppointmentDateMax(today)
);

export const appointmentDateLimitMessage = 'Agendamentos podem ser feitos para até três meses à frente.';
