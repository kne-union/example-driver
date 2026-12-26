const isThenable = (value) => {
    try {
        return !!value && typeof value.then === 'function';
    } catch (e) {
        return false;
    }
};

/**
 * 给用户代码注入的 React 代理：包装 JSX 上的事件处理器，捕获同步异常与异步返回的 Promise 拒绝，
 * 避免事件回调里的错误绕过 React ErrorBoundary 直接抛到全局。
 */
export const createSafeReact = (React, onError) => {
    if (!React || typeof Proxy !== 'function') {
        return React;
    }

    const wrapperCache = new WeakMap();
    const report = (error) => {
        try {
            if (typeof onError === 'function') {
                onError(error);
            }
        } catch (e) {
            // ignore
        }
    };

    const wrapHandler = (handler) => {
        if (typeof handler !== 'function') {
            return handler;
        }
        const cached = wrapperCache.get(handler);
        if (cached) {
            return cached;
        }
        const wrapped = function (...args) {
            let result;
            try {
                result = handler.apply(this, args);
            } catch (error) {
                report(error);
                return undefined;
            }
            if (isThenable(result)) {
                try {
                    result.then(undefined, (error) => report(error));
                } catch (e) {
                    // ignore
                }
            }
            return result;
        };
        wrapperCache.set(handler, wrapped);
        return wrapped;
    };

    const wrapProps = (config) => {
        if (!config || typeof config !== 'object') {
            return config;
        }
        try {
            const keys = Object.keys(config);
            let next = config;
            for (let i = 0; i < keys.length; i += 1) {
                const key = keys[i];
                if (!/^on[A-Z]/.test(key)) {
                    continue;
                }
                let value;
                try {
                    value = config[key];
                } catch (e) {
                    continue;
                }
                if (typeof value !== 'function') {
                    continue;
                }
                if (next === config) {
                    next = Object.assign({}, config);
                }
                next[key] = wrapHandler(value);
            }
            return next;
        } catch (e) {
            return config;
        }
    };

    const createElement = (type, config, ...children) => {
        return React.createElement(type, wrapProps(config), ...children);
    };
    const cloneElement = (element, config, ...children) => {
        return React.cloneElement(element, wrapProps(config), ...children);
    };

    return new Proxy(React, {
        get(target, prop) {
            if (prop === 'createElement') {
                return createElement;
            }
            if (prop === 'cloneElement') {
                return cloneElement;
            }
            return Reflect.get(target, prop);
        }
    });
};

export default createSafeReact;
