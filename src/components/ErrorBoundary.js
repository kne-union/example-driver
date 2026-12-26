import React, {Component} from 'react';
import ErrorComponent from './ErrorComponent';
import {normalizeError, getErrorText} from '../utils/normalizeError';

/** 最简兜底：不依赖 antd/intl/业务组件，自身也不会因为错误值异常而抛错 */
const MinimalError = ({error}) => {
    let text = '组件运行出错';
    try {
        text = getErrorText(error) || text;
    } catch (e) {
        // ignore
    }
    return <div className="example-driver-error" role="alert"><pre>{text}</pre></div>;
};

/** 防止自定义/默认错误展示组件本身再次抛错，把错误漏到页面 */
class FallbackGuard extends Component {
    state = {failed: false, resetKey: this.props.resetKey, errorRef: this.props.errorRef};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    static getDerivedStateFromProps(props, state) {
        if (
            !Object.is(props.resetKey, state.resetKey) ||
            !Object.is(props.errorRef, state.errorRef)
        ) {
            return {failed: false, resetKey: props.resetKey, errorRef: props.errorRef};
        }
        return null;
    }

    render() {
        if (this.state.failed) {
            return <MinimalError error={this.props.error}/>;
        }
        return this.props.children;
    }
}

/**
 * 可重置的错误边界：
 * - 使用 getDerivedStateFromError，渲染阶段任何抛出值都能及时进入错误态（包含 throw null/undefined）
 * - resetKey 变化时自动清空错误态，便于代码修改后恢复预览
 * - 错误展示组件自身再抛错时会降级到最小兜底
 */
class ErrorBoundary extends Component {
    state = {error: null, resetKey: this.props.resetKey};

    static getDerivedStateFromError(error) {
        return {error: normalizeError(error)};
    }

    static getDerivedStateFromProps(props, state) {
        if (!Object.is(props.resetKey, state.resetKey)) {
            return {error: null, resetKey: props.resetKey};
        }
        return null;
    }

    render() {
        const {error} = this.state;
        if (error) {
            const ErrorComp = this.props.errorComponent || ErrorComponent;
            return (
                <FallbackGuard error={error} errorRef={error} resetKey={this.props.resetKey}>
                    <ErrorComp error={error}/>
                </FallbackGuard>
            );
        }
        return this.props.children;
    }
}

export {MinimalError, FallbackGuard};
export default ErrorBoundary;
