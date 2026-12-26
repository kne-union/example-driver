const safeGet = (target, key) => {
    try {
        return target[key];
    } catch (e) {
        return undefined;
    }
};

const safeToString = (value, fallback) => {
    try {
        if (typeof value === 'string') {
            return value;
        }
        if (value == null) {
            return fallback;
        }
        if (typeof value === 'symbol') {
            return value.toString();
        }
        return String(value);
    } catch (e) {
        return fallback;
    }
};

/**
 * 把任意抛出值整理成可安全展示/传递的普通对象。
 * 避免错误对象带有会抛异常的 getter、message 为对象、throw null/undefined 等情况
 * 导致错误展示组件或错误边界本身再次抛错。
 */
export const normalizeError = (value) => {
    const result = {name: 'Error', message: '未知错误', stack: ''};
    try {
        if (typeof value === 'string') {
            result.message = value;
            return result;
        }
        if (value == null) {
            result.message = value === null ? 'null' : 'undefined';
            return result;
        }
        const type = typeof value;
        if (type === 'object' || type === 'function') {
            const name = safeGet(value, 'name');
            const message = safeGet(value, 'message');
            const stack = safeGet(value, 'stack');
            result.name = typeof name === 'string' && name ? name : 'Error';
            let text = '';
            if (typeof message === 'string') {
                text = message;
            } else if (message != null) {
                text = safeToString(message, '');
            }
            if (!text) {
                const fallbackText = safeToString(value, '');
                if (fallbackText && fallbackText !== '[object Object]') {
                    text = fallbackText;
                }
            }
            result.message = text || '未知错误';
            result.stack = typeof stack === 'string' ? stack : safeToString(stack, '');
            return result;
        }
        result.message = safeToString(value, '未知错误') || '未知错误';
    } catch (e) {
        // keep defaults
    }
    return result;
};

export const getErrorText = (error) => {
    try {
        if (typeof error === 'string') {
            return error;
        }
        if (error == null) {
            return '';
        }
        const type = typeof error;
        if (type === 'object' || type === 'function') {
            const message = safeGet(error, 'message');
            if (typeof message === 'string' && message) {
                return message;
            }
            if (message != null) {
                const text = safeToString(message, '');
                if (text && text !== '[object Object]') {
                    return text;
                }
            }
            const normalized = normalizeError(error);
            return normalized.message || normalized.stack || '';
        }
        return safeToString(error, '');
    } catch (e) {
        return '未知错误';
    }
};

export default normalizeError;
