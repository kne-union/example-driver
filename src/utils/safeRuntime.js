export const PREVIEW_PROMISE_MARKER = Symbol.for('kne.previewErrorPromiseMarker');

const reportTo = (onError, error) => {
    try {
        if (typeof onError === 'function') {
            onError(error);
        }
    } catch (e) {
        // ignore
    }
};

const isThenable = (value) => {
    try {
        return !!value && typeof value.then === 'function';
    } catch (e) {
        return false;
    }
};

/** 给用户代码注入的 Promise：实例带当前预览 marker，便于把无栈的原始值拒绝归属到当前实例 */
export const createSafePromise = (marker, NativePromise = Promise) => {
    if (typeof NativePromise !== 'function') {
        return NativePromise;
    }
    class SafePromise extends NativePromise {
    }

    try {
        Object.defineProperty(SafePromise.prototype, PREVIEW_PROMISE_MARKER, {
            value: marker,
            configurable: true,
            writable: true
        });
    } catch (e) {
        // ignore
    }
    return SafePromise;
};

const wrapAsyncCallback = (callback, onError) => {
    return function (...args) {
        try {
            const result = callback.apply(this, args);
            if (isThenable(result)) {
                result.then(undefined, (error) => reportTo(onError, error));
            }
            return result;
        } catch (error) {
            reportTo(onError, error);
            return undefined;
        }
    };
};

/** 给用户代码注入的异步调度器：回调里抛任何值都转交 onError，不冒泡到全局 */
export const createSafeAsyncBindings = (onError) => {
    const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : undefined);
    const bindings = {};
    if (!root) {
        return bindings;
    }
    ['setTimeout', 'setInterval', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask'].forEach((name) => {
        let nativeFn;
        try {
            nativeFn = root[name];
        } catch (e) {
            nativeFn = undefined;
        }
        if (typeof nativeFn !== 'function') {
            return;
        }
        bindings[name] = function (callback, ...args) {
            if (typeof callback !== 'function') {
                return nativeFn.call(root, callback, ...args);
            }
            return nativeFn.call(root, wrapAsyncCallback(callback, onError), ...args);
        };
    });
    return bindings;
};
