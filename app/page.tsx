'use client';
import React, { useState, useRef } from 'react';

export default function FSMEditor() {
    const [states, setStates] = useState(['State1', 'State2']);
    const [messages, setMessages] = useState(['Message1', 'Message2']);
    const [initialState, setInitialState] = useState('State1');
    const [transitions, setTransitions] = useState<Record<string, Record<string, string>>>({
        'State1': { 'Message1': 'State2', 'Message2': 'State1' },
        'State2': { 'Message1': 'State1', 'Message2': 'State2' }
    });
    const [currentFile, setCurrentFile] = useState<string | null>(null);
    const [currentFileName, setCurrentFileName] = useState('FSM Editor');
    const [draggedState, setDraggedState] = useState<string | null>(null);
    const [draggedMessage, setDraggedMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Check if a transition target is valid
    const isValidTransition = (stateName: string, messageName: string) => {
        const target = transitions[stateName]?.[messageName];
        return !target || states.includes(target);
    };

    // Add new state
    const addState = () => {
        const newStateName = `State${states.length + 1}`;
        setStates([...states, newStateName]);
        setTransitions({ ...transitions, [newStateName]: {} });
        if (states.length === 0) {
            setInitialState(newStateName);
        }
    };

    // Add new message
    const addMessage = () => {
        const newMessageName = `Message${messages.length + 1}`;
        setMessages([...messages, newMessageName]);
    };

    // Delete state
    const deleteState = (stateName: string) => {
        if (states.length === 1) {
            alert('Cannot delete the last state');
            return;
        }
        const newStates = states.filter(s => s !== stateName);
        const newTransitions = { ...transitions };
        delete newTransitions[stateName];
        setStates(newStates);
        setTransitions(newTransitions);
        if (initialState === stateName) {
            setInitialState(newStates[0]);
        }
    };

    // Delete message
    const deleteMessage = (messageName: string) => {
        if (messages.length === 1) {
            alert('Cannot delete the last message');
            return;
        }
        const newMessages = messages.filter(m => m !== messageName);
        const newTransitions = { ...transitions };
        // Remove this message from all state transitions
        Object.keys(newTransitions).forEach(state => {
            if (newTransitions[state][messageName]) {
                delete newTransitions[state][messageName];
            }
        });
        setMessages(newMessages);
        setTransitions(newTransitions);
    };

    // Rename state
    const renameState = (oldName: string, newName: string) => {
        if (!newName || newName === oldName) return;
        if (states.includes(newName)) {
            alert('State name already exists');
            return;
        }

        const newStates = states.map(s => s === oldName ? newName : s);
        const newTransitions: Record<string, Record<string, string>> = {};

        // Update state keys and all transition targets
        Object.keys(transitions).forEach(state => {
            const newStateName = state === oldName ? newName : state;
            newTransitions[newStateName] = {};
            Object.keys(transitions[state]).forEach(msg => {
                const target = transitions[state][msg];
                newTransitions[newStateName][msg] = target === oldName ? newName : target;
            });
        });

        setStates(newStates);
        setTransitions(newTransitions);
        if (initialState === oldName) {
            setInitialState(newName);
        }
    };

    // Rename message
    const renameMessage = (oldName: string, newName: string) => {
        if (!newName || newName === oldName) return;
        if (messages.includes(newName)) {
            alert('Message name already exists');
            return;
        }

        const newMessages = messages.map(m => m === oldName ? newName : m);
        const newTransitions = { ...transitions };

        // Update message keys in all states
        Object.keys(newTransitions).forEach(state => {
            if (newTransitions[state][oldName]) {
                newTransitions[state][newName] = newTransitions[state][oldName];
                delete newTransitions[state][oldName];
            }
        });

        setMessages(newMessages);
        setTransitions(newTransitions);
    };

    // Update transition target
    const updateTransition = (stateName: string, messageName: string, targetState: string) => {
        const newTransitions = { ...transitions };
        if (!newTransitions[stateName]) {
            newTransitions[stateName] = {};
        }
        newTransitions[stateName][messageName] = targetState;
        setTransitions(newTransitions);
    };

    // Drag and drop for states
    const handleStateDragStart = (e: React.DragEvent, stateName: string) => {
        setDraggedState(stateName);
    };

    const handleStateDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleStateDrop = (e: React.DragEvent, targetState: string) => {
        e.preventDefault();
        if (draggedState && draggedState !== targetState) {
            const oldIndex = states.indexOf(draggedState);
            const newIndex = states.indexOf(targetState);
            const newStates = [...states];
            newStates.splice(oldIndex, 1);
            newStates.splice(newIndex, 0, draggedState);
            setStates(newStates);
        }
        setDraggedState(null);
    };

    // Drag and drop for messages
    const handleMessageDragStart = (e: React.DragEvent, messageName: string) => {
        setDraggedMessage(messageName);
    };

    const handleMessageDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleMessageDrop = (e: React.DragEvent, targetMessage: string) => {
        e.preventDefault();
        if (draggedMessage && draggedMessage !== targetMessage) {
            const oldIndex = messages.indexOf(draggedMessage);
            const newIndex = messages.indexOf(targetMessage);
            const newMessages = [...messages];
            newMessages.splice(oldIndex, 1);
            newMessages.splice(newIndex, 0, draggedMessage);
            setMessages(newMessages);
        }
        setDraggedMessage(null);
    };

    // New FSM
    const handleNew = () => {
        if (confirm('Create a new FSM? Any unsaved changes will be lost.')) {
            setStates(['State1']);
            setMessages(['Message1']);
            setInitialState('State1');
            setTransitions({ 'State1': {} });
            setCurrentFile(null);
            setCurrentFileName('FSM Editor');
        }
    };

    // Load FSM from XML
    const handleLoad = () => {
        fileInputRef.current?.click();
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const result = event.target?.result;
                if (typeof result !== 'string') return;

                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(result, 'text/xml');

                // Check for parsing errors
                const parserError = xmlDoc.querySelector('parsererror');
                if (parserError) {
                    alert('Error parsing XML file');
                    return;
                }

                const stateMachine = xmlDoc.querySelector('StateMachine');
                const initial = stateMachine?.getAttribute('initial') || '';

                // Parse states (handle both 'states' and 'states1' for the typo in the example)
                const statesNode = stateMachine?.querySelector('states, states1');
                const stateNodes = statesNode ? statesNode.querySelectorAll('state') : [];
                const loadedStates = Array.from(stateNodes).map(node => node.getAttribute('name')).filter((name): name is string => name !== null);

                // Parse messages
                const messagesNode = stateMachine?.querySelector('messages');
                const messageNodes = messagesNode ? messagesNode.querySelectorAll('message') : [];
                const loadedMessages = Array.from(messageNodes).map(node => node.getAttribute('name')).filter((name): name is string => name !== null);

                // Parse transitions
                const loadedTransitions: Record<string, Record<string, string>> = {};
                const stateChanges = stateMachine?.querySelector('stateChanges');
                if (stateChanges) {
                    const stateChangeNodes = stateChanges.querySelectorAll(':scope > state');
                    stateChangeNodes.forEach(stateNode => {
                        const stateName = stateNode.getAttribute('name');
                        if (stateName) {
                            loadedTransitions[stateName] = {};
                            const transitionNodes = stateNode.querySelectorAll('transition');
                            transitionNodes.forEach(transNode => {
                                const message = transNode.getAttribute('message');
                                const targetState = transNode.getAttribute('state');
                                if (message && targetState) {
                                    loadedTransitions[stateName][message] = targetState;
                                }
                            });
                        }
                    });
                }

                setStates(loadedStates.length > 0 ? loadedStates : ['State1']);
                setMessages(loadedMessages.length > 0 ? loadedMessages : ['Message1']);
                setInitialState(initial || (loadedStates.length > 0 ? loadedStates[0] : 'State1'));
                setTransitions(loadedTransitions);
                setCurrentFile(file.name);
                // Set filename without extension
                const nameWithoutExt = file.name.replace(/\.xml$/i, '');
                setCurrentFileName(nameWithoutExt);
            } catch (error) {
                alert('Error loading file: ' + (error as Error).message);
            }
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    };

    // Save FSM to XML
    const generateXML = () => {
        let xml = '<?xml version="1.0"?>\n';
        xml += `<StateMachine initial="${initialState}">\n`;

        // States
        xml += '\t<states>\n';
        states.forEach(state => {
            xml += `\t\t<state name="${state}" />\n`;
        });
        xml += '\t</states>\n';

        // Messages
        xml += '\t<messages>\n';
        messages.forEach(message => {
            xml += `\t\t<message name="${message}" />\n`;
        });
        xml += '\t</messages>\n';

        // State changes
        xml += '\t<stateChanges>\n';
        states.forEach(state => {
            xml += `\t\t<state name="${state}">\n`;
            xml += '\t\t\t<transitions>\n';
            const stateTransitions = transitions[state] || {};
            Object.keys(stateTransitions).forEach(message => {
                const target = stateTransitions[message];
                if (target) {
                    xml += `\t\t\t\t<transition message="${message}" state="${target}" />\n`;
                }
            });
            xml += '\t\t\t</transitions>\n';
            xml += '\t\t</state>\n';
        });
        xml += '\t</stateChanges>\n';

        xml += '</StateMachine>';
        return xml;
    };

    const handleSave = () => {
        if (currentFile) {
            downloadXML(currentFile);
        } else {
            handleSaveAs();
        }
    };

    const handleSaveAs = () => {
        const filename = prompt('Enter filename:', 'fsm.xml');
        if (filename) {
            downloadXML(filename.endsWith('.xml') ? filename : filename + '.xml');
        }
    };

    const downloadXML = (filename: string) => {
        const xml = generateXML();
        const blob = new Blob([xml], { type: 'text/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setCurrentFile(filename);
        // Set filename without extension
        const nameWithoutExt = filename.replace(/\.xml$/i, '');
        setCurrentFileName(nameWithoutExt);
    };

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '24px' }}>{currentFileName}</h1>
                <button onClick={handleNew} style={buttonStyle}>New</button>
                <button onClick={handleLoad} style={buttonStyle}>Load</button>
                <button onClick={handleSave} style={buttonStyle}>Save</button>
                <button onClick={handleSaveAs} style={buttonStyle}>Save As</button>
                <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    accept=".xml"
                    onChange={handleFileSelect}
                />
                {currentFile && <span style={{ color: '#666', fontSize: '14px' }}>{currentFile}</span>}
            </div>

            <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <label style={{ fontWeight: 'bold' }}>Initial State:</label>
                <select
                    value={initialState}
                    onChange={(e) => setInitialState(e.target.value)}
                    style={selectStyle}
                >
                    {states.map(state => (
                        <option key={state} value={state}>{state}</option>
                    ))}
                </select>
            </div>

            <div style={{ marginBottom: '10px', display: 'flex', gap: '10px' }}>
                <button onClick={addState} style={buttonStyle}>Add State</button>
                <button onClick={addMessage} style={buttonStyle}>Add Message</button>
            </div>

            <div style={{
                overflowX: 'auto',
                overflowY: 'auto',
                maxHeight: '600px',
                position: 'relative',
                border: '2px solid #333'
            }}>
                <table style={{ borderCollapse: 'collapse', border: '2px solid #333' }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                        <tr>
                            <th style={{
                                ...headerCellStyle,
                                borderRight: '3px solid #333',
                                position: 'sticky',
                                left: 0,
                                zIndex: 3,
                                backgroundColor: '#f0f0f0'
                            }}>
                                State / Message
                            </th>
                            {messages.map((message, idx) => (
                                <th
                                    key={message}
                                    draggable
                                    onDragStart={(e) => handleMessageDragStart(e, message)}
                                    onDragOver={handleMessageDragOver}
                                    onDrop={(e) => handleMessageDrop(e, message)}
                                    style={{
                                        ...headerCellStyle,
                                        cursor: 'move',
                                        textAlign: 'left'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                                        <input
                                            type="text"
                                            value={message}
                                            onChange={(e) => renameMessage(message, e.target.value)}
                                            onBlur={(e) => {
                                                if (!e.target.value) {
                                                    e.target.value = message;
                                                }
                                            }}
                                            style={{ flex: 1, padding: '4px' }}
                                        />
                                        <button
                                            onClick={() => deleteMessage(message)}
                                            style={deleteButtonStyle}
                                            title="Delete Message"
                                        >
                                            ×
                                        </button>
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody style={{ borderTop: '3px solid #333' }}>
                        {states.map((state, idx) => (
                            <tr key={state}>
                                <td
                                    draggable
                                    onDragStart={(e) => handleStateDragStart(e, state)}
                                    onDragOver={handleStateDragOver}
                                    onDrop={(e) => handleStateDrop(e, state)}
                                    style={{
                                        ...stateCellStyle,
                                        cursor: 'move',
                                        borderRight: '3px solid #333',
                                        position: 'sticky',
                                        left: 0,
                                        zIndex: 1,
                                        backgroundColor: '#f8f8f8'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <input
                                            type="text"
                                            value={state}
                                            onChange={(e) => renameState(state, e.target.value)}
                                            onBlur={(e) => {
                                                if (!e.target.value) {
                                                    e.target.value = state;
                                                }
                                            }}
                                            style={{ width: '120px', padding: '4px', fontWeight: 'bold' }}
                                        />
                                        <button
                                            onClick={() => deleteState(state)}
                                            style={deleteButtonStyle}
                                            title="Delete State"
                                        >
                                            ×
                                        </button>
                                    </div>
                                </td>
                                {messages.map((message) => {
                                    const target = transitions[state]?.[message] || '';
                                    const isValid = isValidTransition(state, message);
                                    return (
                                        <td
                                            key={`${state}-${message}`}
                                            style={{
                                                ...cellStyle,
                                                backgroundColor: !isValid ? '#ffcccc' : 'white',
                                                textAlign: 'center' as const
                                            }}
                                        >
                                            <select
                                                value={target}
                                                onChange={(e) => updateTransition(state, message, e.target.value)}
                                                style={{
                                                    ...selectStyle,
                                                    backgroundColor: !isValid ? '#ffcccc' : 'white',
                                                    color: !isValid ? '#cc0000' : 'black'
                                                }}
                                            >
                                                <option value="">--</option>
                                                {states.map(s => (
                                                    <option key={s} value={s}>{s}</option>
                                                ))}
                                                {!isValid && target && (
                                                    <option value={target}>{target}</option>
                                                )}
                                            </select>
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

const buttonStyle = {
    padding: '8px 16px',
    backgroundColor: '#4CAF50',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
};

const deleteButtonStyle = {
    padding: '2px 6px',
    backgroundColor: '#f44336',
    color: 'white',
    border: 'none',
    borderRadius: '3px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold'
};

const selectStyle = {
    padding: '4px',
    fontSize: '14px',
    border: '1px solid #ccc',
    borderRadius: '3px'
};

const headerCellStyle = {
    padding: '10px',
    backgroundColor: '#f0f0f0',
    border: '1px solid #ccc',
    fontWeight: 'bold'
};

const stateCellStyle = {
    padding: '10px',
    backgroundColor: '#f8f8f8',
    border: '1px solid #ccc',
    fontWeight: 'bold'
};

const cellStyle = {
    padding: '8px',
    border: '1px solid #ccc',
    textAlign: 'center'
};