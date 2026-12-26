import React from 'react';
import classnames from 'classnames';
import LiveCode from './LiveCode';
import MiniCode from './MiniCode';
import ErrorComponent from './ErrorComponent';
import ErrorBoundary from './ErrorBoundary';
import useWaterfallLayout from '../hooks/useWaterfallLayout';
import {getItemKey} from '../utils/waterfallLayout';
import {resolveDevicePreview} from '../utils/devicePreview';

const getItemResetKey = (item) => {
    try {
        if (!item || typeof item !== 'object') {
            return String(item);
        }
        const title = typeof item.title === 'string' ? item.title : '';
        const code = typeof item.code === 'string' ? item.code : '';
        return `${title}\u0001${code}`;
    } catch (e) {
        return '';
    }
};

const MeasuredExample = ({item, index, contextComponent, devicePreview, registerElement}) => {
    const setRef = (el) => registerElement(index, el);
    const safeItem = item && typeof item === 'object' ? item : {};

    return (
        <div ref={setRef} className="example-driver-inner">
            <ErrorBoundary resetKey={getItemResetKey(item)} errorComponent={ErrorComponent}>
                {safeItem.qrcodeUrl ? <MiniCode {...safeItem}/> :
                    <LiveCode {...safeItem}
                              devicePreview={resolveDevicePreview(safeItem.devicePreview, devicePreview)}
                              contextComponent={contextComponent}/>}
            </ErrorBoundary>
        </div>
    );
};

const WaterfallColumns = ({items, contextComponent, devicePreview}) => {
    const {columns, registerElement} = useWaterfallLayout(Array.isArray(items) ? items : []);

    return (
        <div className="example-driver-columns">
            {columns.map((columnEntries, colIndex) => (
                <div key={colIndex} className={classnames('example-driver-item')}>
                    {columnEntries.map(({item, index}) => (
                        <MeasuredExample
                            key={getItemKey(item, index)}
                            item={item}
                            index={index}
                            contextComponent={contextComponent}
                            devicePreview={devicePreview}
                            registerElement={registerElement}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default React.memo(WaterfallColumns);
