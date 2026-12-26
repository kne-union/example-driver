import {useEffect, useRef, useCallback} from 'react';
import {createRoot} from 'react-dom/client';

const DEFAULT_PLACEHOLDER_HEIGHT = 120;
const RUNNER_CLASS = 'example-driver-runner';

const useReactRoot = (containerRef, shouldRender, renderJsx, heightRef, options) => {
    const onHeightRecord = options && options.onHeightRecord;
    const onRunnerChange = options && options.onRunnerChange;
    const containerMount = options && options.containerMount;
    const heightLockVersion = options && options.heightLockVersion;
    const prevHeightLockVersionRef = useRef(heightLockVersion);
    const reactRootRef = useRef(null);
    const runnerRef = useRef(null);
    const mountedRef = useRef(false);
    const heightLockReleasedRef = useRef(false);

    const notifyHeight = useCallback((h) => {
        if (h <= 0) {
            return;
        }
        try {
            if (typeof onHeightRecord === 'function') {
                onHeightRecord(h);
                return;
            }
            heightRef.current = h;
        } catch (e) {
            // ignore
        }
    }, [heightRef, onHeightRecord]);

    const notifyRunnerChange = useCallback((runner) => {
        try {
            if (typeof onRunnerChange === 'function') {
                onRunnerChange(runner);
            }
        } catch (e) {
            // ignore
        }
    }, [onRunnerChange]);

    const getRunner = useCallback(() => {
        const container = containerRef.current;
        if (!container) return null;
        const existing = runnerRef.current;
        if (existing && container.contains(existing)) return existing;
        const found = container.querySelector('.example-driver-runner, .example-driver-placeholder');
        if (found) {
            runnerRef.current = found;
            notifyRunnerChange(found);
            return found;
        }
        return null;
    }, [containerRef, notifyRunnerChange]);

    const createRunner = useCallback((className) => {
        const container = containerRef.current;
        if (!container) return null;
        container.innerHTML = '';
        const runner = document.createElement('div');
        runner.className = className;
        container.appendChild(runner);
        runnerRef.current = runner;
        notifyRunnerChange(runner);
        return runner;
    }, [containerRef, notifyRunnerChange]);

    const ensureRoot = useCallback((runner) => {
        if (!runner) return null;
        if (reactRootRef.current) return reactRootRef.current;
        const root = createRoot(runner);
        reactRootRef.current = root;
        return root;
    }, []);

    const measureRunnerHeight = useCallback((runner) => {
        if (!runner) return 0;
        try {
            const scrollHeight = runner.scrollHeight;
            if (scrollHeight > 0) {
                return scrollHeight;
            }
            return runner.getBoundingClientRect().height || 0;
        } catch (e) {
            return 0;
        }
    }, []);

    const recordHeight = useCallback((runner) => {
        const h = measureRunnerHeight(runner);
        notifyHeight(h);
        return h;
    }, [measureRunnerHeight, notifyHeight]);

    const applyPlaceholderHeight = useCallback((runner) => {
        const savedHeight = heightRef.current > 0 ? heightRef.current : DEFAULT_PLACEHOLDER_HEIGHT;
        runner.className = 'example-driver-placeholder';
        runner.style.height = savedHeight + 'px';
        runner.style.minHeight = savedHeight + 'px';
    }, [heightRef]);

    const releaseHeightLock = useCallback((runner) => {
        if (!runner || heightLockReleasedRef.current) return;
        heightLockReleasedRef.current = true;
        runner.style.height = '';
        runner.style.minHeight = '';
    }, []);

    const applyRunnerHeightLock = useCallback((runner) => {
        if (!runner) {
            return;
        }
        const measured = measureRunnerHeight(runner);
        const lock = heightRef.current;
        if (lock > measured) {
            heightLockReleasedRef.current = false;
            runner.style.minHeight = lock + 'px';
            runner.style.height = '';
            return;
        }
        runner.style.height = '';
        runner.style.minHeight = '';
        heightLockReleasedRef.current = true;
    }, [heightRef, measureRunnerHeight]);

    const resetReactRoot = useCallback(() => {
        runnerRef.current = null;
        notifyRunnerChange(null);
        if (reactRootRef.current) {
            try {
                reactRootRef.current.unmount();
            } catch (e) {
                // ignore
            }
            reactRootRef.current = null;
        }
    }, [notifyRunnerChange]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        if (runnerRef.current && !container.contains(runnerRef.current)) {
            resetReactRoot();
        }

        let runner = getRunner();

        if (shouldRender && !renderJsx) {
            if (!runner) {
                runner = createRunner('example-driver-placeholder');
            }
            applyPlaceholderHeight(runner);
            return;
        }

        if (!shouldRender) {
            mountedRef.current = false;
            heightLockReleasedRef.current = false;

            if (!runner && !(heightRef.current > 0)) {
                return;
            }

            if (!runner) {
                runner = createRunner('example-driver-placeholder');
            }

            try {
                recordHeight(runner);
            } catch (e) {
                // ignore
            }
            applyPlaceholderHeight(runner);

            if (reactRootRef.current) {
                try {
                    reactRootRef.current.render(null);
                } catch (e) {
                    // ignore
                }
            }
            return;
        }

        heightLockReleasedRef.current = false;

        if (!runner) {
            runner = createRunner(RUNNER_CLASS);
        }

        runner.className = RUNNER_CLASS;
        const lockedHeight = heightRef.current > 0 ? heightRef.current : 0;
        if (lockedHeight > 0) {
            runner.style.minHeight = lockedHeight + 'px';
        }

        const root = ensureRoot(runner);

        mountedRef.current = true;
        try {
            root.render(renderJsx);
        } catch (e) {
            // 根渲染同步异常不向宿主页面冒泡（渲染期异常由内部 ErrorBoundary 捕获）
        }

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (mountedRef.current && runner) {
                    try {
                        recordHeight(runner);
                        applyRunnerHeightLock(runner);
                    } catch (e) {
                        // ignore measurement errors
                    }
                }
            });
        });

        return () => {
            mountedRef.current = false;
        };
    }, [containerRef, containerMount, shouldRender, renderJsx, heightRef, getRunner, createRunner, ensureRoot, recordHeight, applyPlaceholderHeight, applyRunnerHeightLock, resetReactRoot]);

    useEffect(() => {
        if (!shouldRender) {
            return;
        }
        const runner = getRunner();
        if (!runner || !runner.classList.contains('example-driver-runner')) {
            prevHeightLockVersionRef.current = heightLockVersion;
            return;
        }
        if (heightLockVersion < prevHeightLockVersionRef.current) {
            applyRunnerHeightLock(runner);
        }
        prevHeightLockVersionRef.current = heightLockVersion;
    }, [heightLockVersion, shouldRender, getRunner, applyRunnerHeightLock]);

    useEffect(() => {
        return () => {
            if (reactRootRef.current) {
                const root = reactRootRef.current;
                reactRootRef.current = null;
                setTimeout(() => {
                    try {
                        root.unmount();
                    } catch (e) {
                        // ignore
                    }
                }, 0);
            }
            runnerRef.current = null;
        };
    }, []);
};

export default useReactRoot;
