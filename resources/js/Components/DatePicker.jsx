import React, { useEffect, useRef } from 'react';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.min.css';
import { Indonesian } from 'flatpickr/dist/l10n/id.js';

function pad2(num) {
    return String(num).padStart(2, '0');
}

function parseDateOnly(val) {
    if (!val) return null;
    const s = String(val).trim().substring(0, 10);
    const parts = s.split('-');
    if (parts.length !== 3) return null;
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function parseDateTime(val) {
    if (!val) return null;
    const str = String(val).trim();
    const localMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (localMatch) {
        const [, y, m, d, hh, mm, ss = '0'] = localMatch;
        return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    }
    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseTimeOnly(val) {
    if (!val) return null;
    const match = String(val).trim().match(/^(\d{2}):(\d{2})/);
    if (!match) return null;
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(match[1]), Number(match[2]), 0);
}

export default function DatePicker({ value, onChange, min, max, className = '', ...props }) {
    const inputRef = useRef(null);
    const fpRef = useRef(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        if (!inputRef.current) return;

        fpRef.current = flatpickr(inputRef.current, {
            locale: Indonesian,
            dateFormat: 'd-m-Y',
            defaultDate: parseDateOnly(value),
            minDate: parseDateOnly(min),
            maxDate: parseDateOnly(max),
            allowInput: true,
            disableMobile: true,
            onChange: (selectedDates) => {
                if (!onChangeRef.current) return;
                if (selectedDates.length > 0) {
                    const date = selectedDates[0];
                    onChangeRef.current({
                        target: {
                            value: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`,
                        },
                    });
                } else {
                    onChangeRef.current({ target: { value: '' } });
                }
            },
        });

        return () => {
            fpRef.current?.destroy();
        };
    }, []);

    useEffect(() => {
        if (fpRef.current && value !== undefined) {
            fpRef.current.setDate(parseDateOnly(value), false);
        }
    }, [value]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('minDate', min ? parseDateOnly(min) : null);
        }
    }, [min]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('maxDate', max ? parseDateOnly(max) : null);
        }
    }, [max]);

    return (
        <input
            type="text"
            ref={inputRef}
            placeholder="dd-mm-yyyy"
            className={`form-control ${className}`.trim()}
            {...props}
        />
    );
}

export function DateTimePicker({ value, onChange, min, max, className = '', ...props }) {
    const inputRef = useRef(null);
    const fpRef = useRef(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        if (!inputRef.current) return;

        fpRef.current = flatpickr(inputRef.current, {
            locale: Indonesian,
            enableTime: true,
            time_24hr: true,
            dateFormat: 'd-m-Y H:i',
            defaultDate: parseDateTime(value),
            minDate: parseDateTime(min),
            maxDate: parseDateTime(max),
            allowInput: true,
            disableMobile: true,
            onChange: (selectedDates) => {
                if (!onChangeRef.current) return;
                if (selectedDates.length > 0) {
                    const date = selectedDates[0];
                    onChangeRef.current({
                        target: {
                            value: `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`,
                        },
                    });
                } else {
                    onChangeRef.current({ target: { value: '' } });
                }
            },
        });

        return () => {
            fpRef.current?.destroy();
        };
    }, []);

    useEffect(() => {
        if (fpRef.current && value !== undefined) {
            fpRef.current.setDate(parseDateTime(value), false);
        }
    }, [value]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('minDate', min ? parseDateTime(min) : null);
        }
    }, [min]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('maxDate', max ? parseDateTime(max) : null);
        }
    }, [max]);

    return (
        <input
            type="text"
            ref={inputRef}
            placeholder="dd-mm-yyyy hh:mm"
            className={`form-control ${className}`.trim()}
            {...props}
        />
    );
}

export function TimePicker({ value, onChange, className = '', disabled = false, ...props }) {
    const inputRef = useRef(null);
    const fpRef = useRef(null);
    const onChangeRef = useRef(onChange);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        if (!inputRef.current) return;

        fpRef.current = flatpickr(inputRef.current, {
            locale: Indonesian,
            enableTime: true,
            noCalendar: true,
            time_24hr: true,
            dateFormat: 'H:i',
            defaultDate: parseTimeOnly(value),
            allowInput: !disabled,
            clickOpens: !disabled,
            disableMobile: true,
            onChange: (selectedDates) => {
                if (!onChangeRef.current) return;
                if (selectedDates.length > 0) {
                    const date = selectedDates[0];
                    onChangeRef.current({
                        target: {
                            value: `${pad2(date.getHours())}:${pad2(date.getMinutes())}`,
                        },
                    });
                } else {
                    onChangeRef.current({ target: { value: '' } });
                }
            },
        });

        return () => {
            fpRef.current?.destroy();
        };
    }, []);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('clickOpens', !disabled);
            fpRef.current.set('allowInput', !disabled);
        }
    }, [disabled]);

    useEffect(() => {
        if (fpRef.current && value !== undefined) {
            fpRef.current.setDate(parseTimeOnly(value), false);
        }
    }, [value]);

    return (
        <input
            type="text"
            ref={inputRef}
            placeholder="hh:mm"
            className={`form-control ${className}`.trim()}
            disabled={disabled}
            {...props}
        />
    );
}
