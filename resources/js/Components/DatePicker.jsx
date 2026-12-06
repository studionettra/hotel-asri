import React, { useEffect, useRef } from 'react';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.min.css';
import { Indonesian } from 'flatpickr/dist/l10n/id.js';

export default function DatePicker({ value, onChange, min, max, className = '', ...props }) {
    const inputRef = useRef(null);
    const fpRef = useRef(null);

    const normalizeDateStr = (val) => {
        if (!val) return '';
        return String(val).substring(0, 10);
    };

    // Format Y-m-d to d/m/Y for flatpickr display
    const getDisplayValue = (val) => {
        const s = normalizeDateStr(val);
        if (!s) return '';
        const parts = s.split('-');
        if (parts.length === 3) {
            return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        return s;
    };

    // Safely parse Y-m-d to local Date object
    const parseToDateObj = (val) => {
        const s = normalizeDateStr(val);
        if (!s) return null;
        const parts = s.split('-');
        if (parts.length === 3) {
            const y = Number(parts[0]);
            const m = Number(parts[1]);
            const d = Number(parts[2]);
            if (y && m && d) {
                return new Date(y, m - 1, d);
            }
        }
        return null;
    };

    const onChangeRef = useRef(onChange);
    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        if (!inputRef.current) return;

        fpRef.current = flatpickr(inputRef.current, {
            locale: Indonesian,
            dateFormat: 'd/m/Y',
            defaultDate: parseToDateObj(value),
            minDate: parseToDateObj(min),
            maxDate: parseToDateObj(max),
            allowInput: true,
            onChange: (selectedDates) => {
                if (onChangeRef.current) {
                    if (selectedDates.length > 0) {
                        const date = selectedDates[0];
                        const y = date.getFullYear();
                        const m = String(date.getMonth() + 1).padStart(2, '0');
                        const d = String(date.getDate()).padStart(2, '0');
                        onChangeRef.current({ target: { value: `${y}-${m}-${d}` } });
                    } else {
                        onChangeRef.current({ target: { value: '' } });
                    }
                }
            },
        });

        return () => {
            if (fpRef.current) {
                fpRef.current.destroy();
            }
        };
    }, []);

    useEffect(() => {
        if (fpRef.current && value !== undefined) {
            fpRef.current.setDate(parseToDateObj(value), false);
        }
    }, [value]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('minDate', min ? parseToDateObj(min) : null);
        }
    }, [min]);

    useEffect(() => {
        if (fpRef.current) {
            fpRef.current.set('maxDate', max ? parseToDateObj(max) : null);
        }
    }, [max]);

    return (
        <input
            type="text"
            ref={inputRef}
            className={`form-control ${className}`.trim()}
            defaultValue={getDisplayValue(value)}
            {...props}
        />
    );
}
