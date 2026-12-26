import React from 'react';
import {createSafeReact} from './createSafeReact';
import {createSafeAsyncBindings, createSafePromise} from './safeRuntime';

const runPreviewCode = ({
    compiledCode,
    scope,
    onRender,
    onRuntimeError,
    sourceURL
}) => {
    if (!compiledCode || typeof onRender !== 'function') {
        return false;
    }

    const safeReact = createSafeReact(React, onRuntimeError);
    const safeBindings = Object.assign(
        {Promise: createSafePromise(sourceURL || 'example-driver')},
        createSafeAsyncBindings(onRuntimeError)
    );
    const safeKeys = Object.keys(safeBindings);

    const safeScope = Array.isArray(scope) ? scope : [];
    const scopeItems = [];
    safeScope.forEach((item) => {
        try {
            if (!item || typeof item !== 'object') {
                return;
            }
            const name = String(item.name);
            // 安全包装优先，避免用户 scope 重名覆盖后绕过隔离
            if (safeKeys.includes(name) || name === 'React' || name === 'render') {
                return;
            }
            scopeItems.push({name, component: item.component});
        } catch (e) {
            // ignore malformed scope item
        }
    });
    const code = `${String(compiledCode)}${sourceURL ? `\n//# sourceURL=${sourceURL}` : ''}`;

    // eslint-disable-next-line no-new-func
    const runnerFunction = new Function(
        'React',
        'render',
        ...scopeItems.map(({name}) => name),
        ...safeKeys,
        code
    );

    runnerFunction(
        safeReact,
        onRender,
        ...scopeItems.map(({component}) => component),
        ...safeKeys.map(key => safeBindings[key])
    );
    return true;
};

export default runPreviewCode;
