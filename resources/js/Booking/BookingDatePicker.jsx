import { useEffect, useRef } from 'react';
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

export default function BookingDatePicker({ id, value, onChange, min, max, className = '' }) {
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
                    onChangeRef.current(`${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`);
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
            id={id}
            ref={inputRef}
            type="text"
            placeholder="dd-mm-yyyy"
            className={className}
        />
    );
}
