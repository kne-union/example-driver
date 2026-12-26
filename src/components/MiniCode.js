import React, {useState} from 'react';
import {useIntl} from '@kne/react-intl';
import withLocale from '../withLocale';
import DescriptionBar from './DescriptionBar';
import CodePanel from './CodePanel';
import ErrorComponent from './ErrorComponent';
import ErrorBoundary from './ErrorBoundary';
import normalizeCode from '../utils/normalizeCode';

const MiniCodeContent = ({code, qrcodeUrl, scope, title, description}) => {
    const {formatMessage} = useIntl();
    const [codeOpen, setCodeOpen] = useState(false);
    return <>
        <div className="example-driver-preview">
            <div className="example-driver-runner">
                <div className="example-driver-mini-code"><img src={qrcodeUrl} alt={formatMessage({id: 'MiniCode.example'})}/></div>
                <div className="example-driver-mini-title">{formatMessage({id: 'MiniCode.scanQrcode'})}</div>
            </div>
        </div>
        <DescriptionBar title={title} description={description} codeOpen={codeOpen}
                        onToggle={() => setCodeOpen(!codeOpen)}/>
        {codeOpen && <CodePanel code={normalizeCode(code)} scope={scope} editable={false}/>}
    </>;
};

const MiniCodeInner = withLocale(MiniCodeContent);

const MiniCode = (props) => {
    let resetKey = '';
    try {
        resetKey = typeof props.code === 'string' ? props.code : '';
    } catch (e) {
        resetKey = '';
    }
    return (
        <ErrorBoundary resetKey={resetKey} errorComponent={ErrorComponent}>
            <MiniCodeInner {...props}/>
        </ErrorBoundary>
    );
};

export default MiniCode;
