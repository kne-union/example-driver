import React, {useMemo} from 'react';
import classnames from 'classnames';
import DriverItem from './DriverItem';
import WaterfallColumns from './WaterfallColumns';
import ErrorComponent from './ErrorComponent';
import ErrorBoundary from './ErrorBoundary';
import {partitionList, getItemKey} from '../utils/waterfallLayout';

const getListResetKey = (list) => {
    if (!Array.isArray(list)) {
        return typeof list === 'string' ? list : '';
    }
    try {
        return list.map((item) => {
            if (!item || typeof item !== 'object') {
                return String(item);
            }
            const title = typeof item.title === 'string' ? item.title : '';
            const code = typeof item.code === 'string' ? item.code : '';
            return `${title}\u0001${code}`;
        }).join('\u0000');
    } catch (e) {
        return '';
    }
};

const ExampleDriverContent = ({list, isFull, devicePreview, contextComponent, className, ...props}) => {
    const isFullLayout = isFull === true || list.length < 2;

    const {fullItems, normalItems} = useMemo(() => {
        if (isFullLayout) {
            return {fullItems: [], normalItems: list};
        }
        return partitionList(list);
    }, [list, isFullLayout]);

    if (isFullLayout) {
        return (
            <div {...props} className={classnames('example-driver', className)}>
                <DriverItem isFull devicePreview={devicePreview} contextComponent={contextComponent} list={list}/>
            </div>
        );
    }

    return (
        <div {...props} className={classnames('example-driver', className)}>
            {fullItems.map((item, index) => (
                <DriverItem
                    key={getItemKey(item, index)}
                    isFull
                    contextComponent={contextComponent}
                    devicePreview={devicePreview}
                    list={[item]}
                />
            ))}
            {normalItems.length > 0 && (
                <WaterfallColumns items={normalItems} devicePreview={devicePreview} contextComponent={contextComponent}/>
            )}
        </div>
    );
};

const ExampleDriver = (props) => {
    let resetKey = '';
    try {
        resetKey = getListResetKey(props.list);
    } catch (e) {
        resetKey = '';
    }
    return (
        <ErrorBoundary resetKey={resetKey} errorComponent={ErrorComponent}>
            <ExampleDriverContent {...props}/>
        </ErrorBoundary>
    );
};

export default React.memo(ExampleDriver);
