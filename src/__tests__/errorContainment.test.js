import React from 'react';
import {render, waitFor, act, fireEvent} from '@testing-library/react';
import ExampleDriver from '../components/ExampleDriver';

jest.mock('@monaco-editor/react', () => () => <div data-testid="monaco"/>, {virtual: true});

const makeList = (code, extra = {}) => [{
    title: 'test',
    description: 'test',
    code,
    scope: [],
    mounted: true,
    ...extra
}];

const getErrorEl = container => container.querySelector('.example-driver-error');

describe('error containment', () => {
    let rejections;
    let consoleErrorSpy;

    beforeEach(() => {
        rejections = [];
        window.addEventListener('unhandledrejection', (event) => {
            rejections.push(event.reason);
        });
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it('contains render errors and keeps the host intact', async () => {
        const code = `
const Component = () => { throw new Error('render boom'); };
render(<Component />);
`;
        const {container} = render(<div><span id="host">host</span><ExampleDriver list={makeList(code)}/></div>);
        await waitFor(() => {
            expect(getErrorEl(container)).toBeTruthy();
        }, {timeout: 3000});
        expect(getErrorEl(container).textContent).toContain('render boom');
        expect(container.querySelector('#host')).toBeTruthy();
        expect(rejections).toEqual([]);
    });

    it('contains errors thrown from event handlers', async () => {
        const code = `
const Component = () => <button id="boom" onClick={() => { throw new Error('click boom'); }}>boom</button>;
render(<Component />);
`;
        const {container} = render(<ExampleDriver list={makeList(code)}/>);
        await waitFor(() => {
            expect(container.querySelector('#boom')).toBeTruthy();
        }, {timeout: 3000});
        fireEvent.click(container.querySelector('#boom'));
        await waitFor(() => {
            expect(getErrorEl(container)).toBeTruthy();
        }, {timeout: 3000});
        expect(getErrorEl(container).textContent).toContain('click boom');
        expect(rejections).toEqual([]);
    });

    it('does not crash the host for malformed scope or code panel toggle', async () => {
        const code = `const Component = () => <div>ok</div>; render(<Component />);`;
        const {container} = render(<div><span id="host">host</span><ExampleDriver list={makeList(code, {scope: [null]})}/></div>);
        await waitFor(() => expect(container.querySelector('#host')).toBeTruthy());
        fireEvent.click(container.querySelector('.example-driver-switch'));
        await waitFor(() => expect(container.querySelector('#host')).toBeTruthy());
        expect(container.querySelector('#host')).toBeTruthy();
    });

    it('renders a safe message for weird thrown objects', async () => {
        const code = `
const Component = () => { throw { message: { toString() { throw new Error('nested'); } } }; };
render(<Component />);
`;
        const {container} = render(<div><span id="host">host</span><ExampleDriver list={makeList(code)}/></div>);
        await waitFor(() => {
            expect(getErrorEl(container)).toBeTruthy();
        }, {timeout: 3000});
        expect(getErrorEl(container).textContent).toContain('未知错误');
        expect(container.querySelector('#host')).toBeTruthy();
    });

    it('recovers after the code is fixed', async () => {
        const bad = `const Component = () => { throw new Error('boom'); }; render(<Component />);`;
        const good = `const Component = () => <div id="good">good</div>; render(<Component />);`;
        const {container, rerender} = render(<ExampleDriver list={makeList(bad)}/>);
        await waitFor(() => expect(getErrorEl(container)).toBeTruthy(), {timeout: 3000});
        rerender(<ExampleDriver list={makeList(good)}/>);
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 900));
        });
        await waitFor(() => expect(container.querySelector('#good')).toBeTruthy(), {timeout: 3000});
        expect(getErrorEl(container)).toBeFalsy();
    });
});
