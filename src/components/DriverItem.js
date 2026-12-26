import React from 'react';
import classnames from 'classnames';
import LiveCode from './LiveCode';
import MiniCode from './MiniCode';
import ErrorComponent from './ErrorComponent';
import ErrorBoundary from './ErrorBoundary';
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

const ItemRenderer = ({item, devicePreview, contextComponent}) => {
    const safeItem = item && typeof item === 'object' ? item : {};
    return safeItem.qrcodeUrl ? <MiniCode {...safeItem}/> : <LiveCode {...safeItem}
                                                                          devicePreview={resolveDevicePreview(safeItem.devicePreview, devicePreview)}
                                                                          contextComponent={contextComponent}/>;
};

const DriverItemContent = ({isFull, devicePreview, contextComponent, list}) => {
    if (!Array.isArray(list)) {
        throw new Error('示例列表 list 必须是数组');
    }
    return <div className={classnames('example-driver-item', {'is-full': isFull})}>
        {list.map((item, index) => (
            <div key={((item && item.title) || 'example') + '_' + index} className="example-driver-inner">
                <ErrorBoundary resetKey={getItemResetKey(item)} errorComponent={ErrorComponent}>
                    <ItemRenderer item={item} devicePreview={devicePreview} contextComponent={contextComponent}/>
                </ErrorBoundary>
            </div>
        ))}
    </div>;
};

const DriverItem = (props) => {
    const resetKey = Array.isArray(props.list) ? props.list.map(getItemResetKey).join('\u0000') : '';
    return (
        <ErrorBoundary resetKey={resetKey} errorComponent={ErrorComponent}>
            <DriverItemContent {...props}/>
        </ErrorBoundary>
    );
};

export default React.memo(DriverItem);
