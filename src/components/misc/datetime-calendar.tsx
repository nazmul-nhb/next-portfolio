'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useClock, useMediaQuery, useMount } from 'nhb-hooks';
import { BanglaCalendar, Chronos, digitToBangla } from 'nhb-toolbox';
import { toTrainCase } from 'nhb-toolbox/change-case';
import type { DayPart } from 'nhb-toolbox/date/types';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Fragment } from 'react/jsx-runtime';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** Bangla weekday header abbreviations — Sun→Sat order (matches JS `getDay()`) */
const BANGLA_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'] as const;

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------

/** Advance a Chronos-based month by delta months (normalized to day 1 to avoid month-end overflow) */
function shiftMonth(d: Date, delta: number): Date {
    return new Chronos(d).startOf('month').addMonths(delta).toDate();
}

/**
 * Builds the day cells for a Bangla month calendar view using `BanglaCalendar`.
 */
function buildBanglaMonth(bnCal: BanglaCalendar) {
    const today = new BanglaCalendar();
    const isCurrMonth = bnCal.year.en === today.year.en && bnCal.month.en === today.month.en;

    const days = Array.from({ length: bnCal.daysInMonth() }, (_, i) => {
        const dayNum = i + 1;
        return {
            bDay: digitToBangla(dayNum),
            isToday: isCurrMonth && dayNum === today.date.en,
        };
    });

    return {
        monthYear: bnCal.format('mmmm yyyy'),
        startDow: bnCal.startOfMonth().weekDay, // 0 = Sun,
        days,
    };
}

const DAY_PARTS: Record<DayPart, string> = {
    morning: 'সকাল',
    afternoon: 'বিকেল',
    evening: 'সন্ধ্যা',
    night: 'রাত',
    lateNight: 'গভীর রাত',
    midnight: 'মধ্যরাত',
};

// ------------------------------------------------------------------
// BanglaMonthView
// ------------------------------------------------------------------

interface BanglaMonthViewProps {
    bnDate: BanglaCalendar;
}

function BanglaMonthView({ bnDate }: BanglaMonthViewProps) {
    const { monthYear, startDow, days } = useMemo(() => {
        return buildBanglaMonth(bnDate);
    }, [bnDate]);

    return useMount(
        <div className="w-full min-w-52 flex-1 shrink-0 text-sm font-tiro">
            {/* Bangla month + year heading */}
            <div className="text-center text-lg mb-2 px-2 font-anek">{monthYear}</div>

            {/* Weekday header row */}
            <div className="grid grid-cols-7 gap-px mb-1">
                {BANGLA_WEEKDAYS.map((w) => (
                    <div
                        className="text-muted-foreground text-center h-7 flex items-center justify-center font-medium"
                        key={w}
                    >
                        {w}
                    </div>
                ))}
            </div>

            {/* Day grid — leading empty cells then Bangla day numbers */}
            <div className="grid grid-cols-7 gap-px">
                {Array.from({ length: startDow }, (_, i) => (
                    <div className="w-7" key={`e${i}`} />
                ))}
                {days.map(({ bDay, isToday }, i) => (
                    <div
                        className={cn(
                            'size-7.5 flex items-center justify-center rounded-md select-none',
                            isToday
                                ? 'bg-accent-foreground hover:text-muted hover:bg-muted-foreground text-accent font-bold'
                                : 'hover:bg-muted'
                        )}
                        key={bDay.concat(`${i}`)}
                    >
                        {bDay}
                    </div>
                ))}
            </div>
        </div>
    );
}

function season(str: string) {
    const match = str.match(/\(([^)]+)\)/);
    return match ? match[1] : '';
}

// ------------------------------------------------------------------
// DateTimeCalendar (main component)
// ------------------------------------------------------------------

export default function DateTimeCalendar() {
    const [open, setOpen] = useState(false);
    const [isBnCal, setIsBnCal] = useState(false);
    const [isBnTime, setIsBnTime] = useState(!isBnCal);
    const [month, setMonth] = useState<Date>(() => new Date());
    const [bnMonth, setBnMonth] = useState<BanglaCalendar>(() => new BanglaCalendar());

    // const pathname = usePathname();

    const isMobile = useMediaQuery({ maxWidth: 480 });

    const { time, formatted } = useClock({ interval: 'frame', format: 'HH:mm' });

    const clockTime = useMemo(() => {
        return isBnTime
            ? time.formatBangla(
                  `dd, DD mmmm (S), YYYY hh:mm:ss [(${DAY_PARTS[time.getPartOfDay()]})]`
              )
            : time.format(
                  `dd, DD mmm [(${season(time.season({ preset: 'bangladesh' }))})], YYYY hh:mm:ss [(${toTrainCase(time.getPartOfDay())})]`
              );
    }, [time, isBnTime]);

    const handlePrev = useCallback(() => {
        if (isBnCal) {
            setBnMonth((m) => m.addMonths(-1, false));
        } else {
            setMonth((m) => shiftMonth(m, -1));
        }
    }, [isBnCal]);

    const handleNext = useCallback(() => {
        if (isBnCal) {
            setBnMonth((m) => m.addMonths(1, false));
        } else {
            setMonth((m) => shiftMonth(m, 1));
        }
    }, [isBnCal]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (open) {
                if (event.key === 'ArrowLeft') {
                    handlePrev();
                } else if (event.key === 'ArrowRight') {
                    handleNext();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleNext, handlePrev, open]);

    return useMount(
        <Popover onOpenChange={setOpen} open={open}>
            <PopoverTrigger asChild>
                <button
                    aria-label="Open calendar"
                    className={cn(
                        'fixed z-50 font-source-sans',
                        'right-3 bottom-3',
                        'size-12.5 rounded-full shadow-xl',
                        'bg-primary text-primary-foreground',
                        'flex flex-col items-center justify-center gap-0.5',
                        'transition-all duration-200 hover:scale-105',
                        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2'
                    )}
                    type="button"
                >
                    <span className="text-base leading-tight animate-pulse animation-duration-1000 font-bold tabular-nums font-digital tracking-wider">
                        {formatted}
                    </span>
                    <span className="text-xs leading-none opacity-80 tabular-nums font-source-sans">
                        {time.format('mmm DD')}
                    </span>
                </button>
            </PopoverTrigger>

            {/* ── Popover ── */}
            <PopoverContent
                align={isMobile ? 'start' : 'end'}
                className="w-auto p-0 min-w-84 overflow-hidden"
                side="top"
                sideOffset={10}
            >
                {/* Header: prev / month labels + calendar switcher / next */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 border-b">
                    <button
                        aria-label="Previous month"
                        className="size-7 flex items-center justify-center rounded-md hover:bg-muted transition-colors"
                        onClick={handlePrev}
                        type="button"
                    >
                        <ChevronLeft className="size-4" />
                    </button>

                    <div className="flex flex-col items-center gap-1.5">
                        {/* Gregorian / বাংলা pill toggle */}
                        <div className="flex rounded-md overflow-hidden border text-sm">
                            <button
                                className={cn(
                                    'px-3 py-1 transition-colors font-source-sans',
                                    !isBnCal
                                        ? 'bg-primary text-primary-foreground'
                                        : 'hover:bg-muted'
                                )}
                                onClick={() => {
                                    setIsBnCal(false);
                                    setIsBnTime(true);
                                }}
                                type="button"
                            >
                                Gregorian
                            </button>
                            <button
                                className={cn(
                                    'px-3 py-1 transition-colors border-l font-anek',
                                    isBnCal
                                        ? 'bg-primary text-primary-foreground'
                                        : 'hover:bg-muted'
                                )}
                                onClick={() => {
                                    setIsBnCal(true);
                                    setIsBnTime(false);
                                }}
                                type="button"
                            >
                                বাংলা
                            </button>
                        </div>
                    </div>

                    <button
                        aria-label="Next month"
                        className="size-7 flex items-center justify-center rounded-md hover:bg-muted transition-colors"
                        onClick={handleNext}
                        type="button"
                    >
                        <ChevronRight className="size-4" />
                    </button>
                </div>

                {/* Calendar body */}
                <div className="p-3">
                    {isBnCal ? (
                        <Fragment>
                            <BanglaMonthView bnDate={bnMonth} />

                            <div
                                className={cn(
                                    'border-t mt-2 text-sm text-muted-foreground text-center select-none pb-1 pt-3',
                                    isBnTime ? 'font-tiro' : 'font-source-sans'
                                )}
                                onClick={() => setIsBnTime((t) => !t)}
                            >
                                {clockTime}
                            </div>
                        </Fragment>
                    ) : (
                        <Calendar
                            className="w-full p-0"
                            classNames={{
                                months: 'w-full flex flex-col sm:flex-row gap-4',
                                month: 'w-full flex flex-col gap-4 font-source-sans',
                                weekdays: 'flex w-full justify-between',
                                week: 'flex w-full mt-2 justify-between',
                            }}
                            footer={
                                <div
                                    className={cn(
                                        'border-t mt-2 text-sm text-muted-foreground text-center select-none pb-1 pt-3',
                                        isBnTime ? 'font-tiro' : 'font-source-sans'
                                    )}
                                    onClick={() => setIsBnTime((t) => !t)}
                                >
                                    {clockTime}
                                </div>
                            }
                            hideNavigation
                            month={month}
                            numberOfMonths={1}
                            onMonthChange={setMonth}
                        />
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
