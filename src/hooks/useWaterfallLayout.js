import {useCallback, useEffect, useRef, useState} from 'react';
import {useDebouncedCallback} from 'use-debounce';
import {assignWaterfallColumns, columnsEqual} from '../utils/waterfallLayout';

const HEIGHT_DELTA_THRESHOLD = 2;

const useWaterfallLayout = (items) => {
    const itemsRef = useRef(items);
    itemsRef.current = items;

    const [columns, setColumns] = useState(() => assignWaterfallColumns(items, {}));
    const heightsRef = useRef({});
    const observerRef = useRef(null);
    const elementMapRef = useRef(new Map());
    const rafRef = useRef(null);

    const recalculate = useCallback(() => {
        const next = assignWaterfallColumns(itemsRef.current, heightsRef.current);
        setColumns((prev) => (columnsEqual(prev, next) ? prev : next));
    }, []);

    const scheduleRecalculate = useDebouncedCallback(() => {
        recalculate();
    }, 150);

    const measureAll = useCallback(() => {
        let changed = false;
        elementMapRef.current.forEach((el, index) => {
            if (!el) return;
            let h = 0;
            try {
                h = el.getBoundingClientRect().height;
            } catch (e) {
                return;
            }
            const prev = heightsRef.current[index] || 0;
            if (h > 0 && Math.abs(h - prev) >= HEIGHT_DELTA_THRESHOLD) {
                heightsRef.current[index] = h;
                changed = true;
            }
        });
        if (changed) {
            scheduleRecalculate();
        }
    }, [scheduleRecalculate]);

    const scheduleMeasure = useCallback(() => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
        }
        rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            try {
                measureAll();
            } catch (e) {
                // ignore measurement errors to keep host page safe
            }
        });
    }, [measureAll]);

    const ensureObserver = useCallback(() => {
        if (observerRef.current) return;
        if (typeof window === 'undefined' || typeof window.ResizeObserver !== 'function') return;

        const ro = new window.ResizeObserver(() => {
            try {
                scheduleMeasure();
            } catch (e) {
                // ignore
            }
        });
        elementMapRef.current.forEach((el) => {
            if (el) ro.observe(el);
        });
        observerRef.current = ro;
    }, [scheduleMeasure]);

    const registerElement = useCallback((index, el) => {
        const prev = elementMapRef.current.get(index);
        if (prev === el) return;

        if (observerRef.current && prev) {
            observerRef.current.unobserve(prev);
        }

        if (el) {
            elementMapRef.current.set(index, el);
            if (observerRef.current) {
                observerRef.current.observe(el);
            }
        } else {
            elementMapRef.current.delete(index);
            delete heightsRef.current[index];
        }

        ensureObserver();

        if (el) {
            requestAnimationFrame(() => {
                let h = 0;
                try {
                    h = el.getBoundingClientRect().height;
                } catch (e) {
                    return;
                }
                const prevHeight = heightsRef.current[index] || 0;
                if (h > 0 && Math.abs(h - prevHeight) >= HEIGHT_DELTA_THRESHOLD) {
                    heightsRef.current[index] = h;
                    scheduleRecalculate();
                }
            });
        }
    }, [ensureObserver, scheduleRecalculate]);

    useEffect(() => {
        const onResize = () => scheduleMeasure();
        window.addEventListener('resize', onResize, {passive: true});
        return () => window.removeEventListener('resize', onResize);
    }, [scheduleMeasure]);

    useEffect(() => {
        if (observerRef.current) {
            observerRef.current.disconnect();
            observerRef.current = null;
        }
        heightsRef.current = {};
        elementMapRef.current = new Map();
        setColumns(assignWaterfallColumns(items, {}));
    }, [items]);

    useEffect(() => {
        return () => {
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
            }
            if (observerRef.current) {
                observerRef.current.disconnect();
                observerRef.current = null;
            }
            scheduleRecalculate.cancel();
        };
    }, [scheduleRecalculate]);

    return {columns, registerElement};
};

export default useWaterfallLayout;
