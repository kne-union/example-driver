import {useEffect, useRef} from 'react';
import {normalizeError} from '../utils/normalizeError';
import {PREVIEW_PROMISE_MARKER} from '../utils/safeRuntime';

const REGISTRY_KEY = Symbol.for('kne.previewErrorRegistry');
const INSTALLED_KEY = Symbol.for('kne.previewErrorTrapInstalled');

let markerSeed = 0;

/** 为每次预览代码生成唯一的 sourceURL 标记，便于把异步/未捕获错误归属到当前预览实例 */
export const createPreviewMarker = (prefix = 'example-driver') => {
    markerSeed += 1;
    return `kne-${prefix}-${Date.now().toString(36)}-${markerSeed}-${Math.random().toString(36).slice(2, 8)}.js`;
};

const getRegistry = () => {
    if (typeof window === 'undefined') {
        return null;
    }
    const root = typeof globalThis !== 'undefined' ? globalThis : window;
    if (!root[REGISTRY_KEY] || typeof root[REGISTRY_KEY].get !== 'function') {
        root[REGISTRY_KEY] = new Map();
    }
    return root[REGISTRY_KEY];
};

const getStackText = (value) => {
    try {
        const stack = value && value.stack;
        return typeof stack === 'string' ? stack : '';
    } catch (e) {
        return '';
    }
};

const findMarker = (registry, text) => {
    if (!text || typeof text !== 'string') {
        return null;
    }
    for (const marker of registry.keys()) {
        if (text.includes(marker)) {
            return marker;
        }
    }
    return null;
};

const dispatchToMarker = (registry, marker, value) => {
    const handler = registry.get(marker);
    if (typeof handler === 'function') {
        try {
            handler(normalizeError(value));
        } catch (e) {
            // ignore
        }
    }
};

const blockEvent = (event) => {
    try {
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }
    } catch (e) {
        // ignore
    }
    try {
        if (event && typeof event.stopImmediatePropagation === 'function') {
            event.stopImmediatePropagation();
        }
    } catch (e) {
        // ignore
    }
};

const handleWindowError = (event) => {
    const registry = getRegistry();
    if (!registry || registry.size === 0) {
        return;
    }
    let marker = null;
    try {
        const filename = event && event.filename ? String(event.filename) : '';
        marker = findMarker(registry, filename) || findMarker(registry, getStackText(event && event.error));
    } catch (e) {
        marker = null;
    }
    if (!marker) {
        return;
    }
    blockEvent(event);
    dispatchToMarker(registry, marker, event && event.error !== undefined ? event.error : event && event.message);
};

const handleUnhandledRejection = (event) => {
    const registry = getRegistry();
    if (!registry || registry.size === 0) {
        return;
    }
    let marker = null;
    try {
        const reason = event && event.reason;
        const promise = event && event.promise;
        marker = findMarker(registry, getStackText(reason));
        if (!marker && promise) {
            let tagged;
            try {
                tagged = promise[PREVIEW_PROMISE_MARKER];
            } catch (e) {
                tagged = undefined;
            }
            if (typeof tagged === 'string' && registry.has(tagged)) {
                marker = tagged;
            }
        }
    } catch (e) {
        marker = null;
    }
    if (!marker) {
        return;
    }
    blockEvent(event);
    dispatchToMarker(registry, marker, event && event.reason);
};

/** 页面级只安装一次；跨包副本通过全局 registry 共享 marker 归属 */
export const ensurePreviewErrorTrap = () => {
    if (typeof window === 'undefined') {
        return;
    }
    const root = typeof globalThis !== 'undefined' ? globalThis : window;
    if (root[INSTALLED_KEY]) {
        return;
    }
    root[INSTALLED_KEY] = true;
    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
};

export const registerPreviewErrorHandler = (marker, onError) => {
    const registry = getRegistry();
    if (!registry || !marker) {
        return () => {};
    }
    ensurePreviewErrorTrap();
    const stored = typeof onError === 'function' ? onError : null;
    registry.set(marker, stored);
    return () => {
        if (registry.get(marker) === stored) {
            // 保留占位：组件卸载后迟到的异步错误仍需被吞掉，避免漏到宿主页面
            registry.set(marker, null);
        }
    };
};

/**
 * 监听全局 error / unhandledrejection，只拦截能归属到当前预览 marker 的错误：
 * - 调用栈 / ErrorEvent.filename / SafePromise 标记
 * - event.preventDefault() + stopImmediatePropagation() 阻断默认上报与后续监听
 * - 错误交给 onError 在组件内部展示，不让错误漏到宿主页面
 */
export const usePreviewErrorTrap = (marker, onError) => {
    const handlerRef = useRef(onError);
    handlerRef.current = onError;

    useEffect(() => {
        if (!marker) {
            return undefined;
        }
        const dispatch = (error) => {
            try {
                if (typeof handlerRef.current === 'function') {
                    handlerRef.current(error);
                }
            } catch (e) {
                // ignore
            }
        };
        return registerPreviewErrorHandler(marker, dispatch);
    }, [marker]);
};

if (typeof window !== 'undefined') {
    ensurePreviewErrorTrap();
}

export default usePreviewErrorTrap;
