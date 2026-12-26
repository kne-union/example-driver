import React from 'react';
import {memo} from 'react';
import {getErrorText} from '../utils/normalizeError';

const ErrorComponent = memo(({error}) => {
    const text = error != null ? getErrorText(error) : '';
    return (<div className="example-driver-error" role="alert">
        {error != null && <pre>{text}</pre>}
    </div>);
});

export default ErrorComponent;
