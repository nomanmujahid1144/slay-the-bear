'use client'

// src/app/components/dashboard/MrFinleyTab.tsx
// Mr. Finley Tab — Empty state + Chat state
// Toggle via hasMessages state
// AI integration handled in Phase 2

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    ExampleBulbIcon,
    ExploreIcon, FileEditIcon, MessageSendIcon,
    StarIcon
} from '../icons';
import { DefaultCard } from '../cards';
import { DefaultButton } from '../buttons/Default';
import { FinleyReplySkeleton } from '../skeletons';
import { finleyService, FinleyStreamError } from '@/services/finley.service';
import { useAuthStore } from '@/stores/useAuthStore';
import { createTypewriter, formatChatTime, formatFinleyText, getGreetingPart } from '@/app/utils/finley';
import type { FinleyDisclosure } from '@/types/finley';

// ── Types ──────────────────────────────────────────────────────────────────────
interface Message {
    id: string;
    role: 'ai' | 'user';
    text: string;
    timestamp: string;
    intent?: string;     // from the AI reply metadata — used for "Topics Covered"
}

// ── Quick action chips ─────────────────────────────────────────────────────────
// Text-only for now — "Quiz me" and "Related lessons" are hidden until Mr. Finley supports them
const QUICK_ACTIONS = [
    { id: '1', label: 'Explain a concept', icon: <ExploreIcon size={12} /> },
    { id: '2', label: 'Show me examples', icon: <ExampleBulbIcon size={15} /> },
];

// ── Suggested questions (bottom of chat) ──────────────────────────────────────
const SUGGESTED = [
    'What is compound interest?',
    'Explain ETFs simply',
    'How do dividends work?',
    "What's a bear market?",
    'Should I invest in crypto?',
];

// ── Welcome message (static — shown as the first message of every chat) ──────
const WELCOME_TEXT = "Hey there! I'm Mr. Finley, your personal financial guide. Ask me anything about investing, markets, or your lessons — I'm here to help you slay the bear! 🐻";

// Messages are limited to 2000 characters by the AI server
const MAX_MESSAGE_LENGTH = 2000;

// The AI server keeps a conversation for 24 hours — the saved chat expires with it
const CHAT_STORAGE_TTL_MS = 24 * 60 * 60 * 1000;

// ── Component ─────────────────────────────────────────────────────────────────
export const MrFinleyTab = () => {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);

    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [sending, setSending] = useState(false);
    const [sessionId, setSessionId] = useState<string | undefined>(undefined);

    // Disclosure gate — the AI server does not enforce it, so the chat is blocked here until accepted
    const [accepted, setAccepted] = useState<boolean | null>(null);
    const [disclosure, setDisclosure] = useState<FinleyDisclosure | null>(null);
    const [showDisclosure, setShowDisclosure] = useState(false);
    const [accepting, setAccepting] = useState(false);

    const restoredKeyRef = useRef<string | null>(null);
    const messagesRef = useRef<HTMLDivElement>(null);
    const abortRef = useRef<AbortController | null>(null);
    const [waiting, setWaiting] = useState(false);   // sent, first word not received yet

    const hasMessages = messages.length > 0;

    // ── Saved chat (this browser tab only) ────────────────────────────────────
    // Keeps the chat + AI session through a refresh. Saved per user, cleared when the tab closes.

    const storageKey = user?.id ? `finley-chat-${user.id}` : null;

    useEffect(() => {
        if (!storageKey || restoredKeyRef.current === storageKey) return;
        restoredKeyRef.current = storageKey;
        try {
            const raw = sessionStorage.getItem(storageKey);
            if (!raw) return;
            const saved = JSON.parse(raw);
            if (Date.now() - saved.savedAt > CHAT_STORAGE_TTL_MS || !Array.isArray(saved.messages)) {
                sessionStorage.removeItem(storageKey);
                return;
            }
            setMessages(saved.messages);
            setSessionId(saved.sessionId);
        } catch {
            // unreadable or blocked storage — start a fresh chat
        }
    }, [storageKey]);

    useEffect(() => {
        // Wait until the reply is complete so half-typed text is never saved
        if (!storageKey || sending || messages.length === 0) return;
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({ messages, sessionId, savedAt: Date.now() }));
        } catch {
            // storage full or blocked — the chat still works, it just isn't kept
        }
    }, [storageKey, messages, sessionId, sending]);

    // ── Disclosure ────────────────────────────────────────────────────────────

    const checkDisclosure = async () => {
        try {
            const { data: status } = await finleyService.getDisclosureStatus();
            if (status.requires_acceptance) {
                const { data: current } = await finleyService.getDisclosure();
                setDisclosure(current);
                setAccepted(false);
                setShowDisclosure(true);
            } else {
                setAccepted(true);
            }
        } catch {
            // handled by errorHandler — sending retries this check
        }
    };

    useEffect(() => {
        checkDisclosure();
    }, []);

    const handleAcceptDisclosure = async () => {
        if (!disclosure) return;
        setAccepting(true);
        try {
            await finleyService.acceptDisclosure({ version: disclosure.disclosure_version });
            setAccepted(true);
            setShowDisclosure(false);
        } catch {
            // handled by errorHandler
        } finally {
            setAccepting(false);
        }
    };

    // ── Chat ──────────────────────────────────────────────────────────────────

    // Scroll only the message box (scrollIntoView also moved the whole page)
    useEffect(() => {
        const box = messagesRef.current;
        if (box) box.scrollTop = box.scrollHeight;
    }, [messages, waiting]);

    // Stop an unfinished reply if the user leaves the page
    useEffect(() => () => abortRef.current?.abort(), []);

    const handleSend = async (text: string) => {
        const message = text.trim();
        if (!message || sending) return;

        // Not accepted yet (or the check failed) → (re)run the check instead of chatting
        if (accepted !== true) {
            await checkDisclosure();
            return;
        }

        const previous = messages;
        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: 'user',
            text: message,
            timestamp: formatChatTime(),
        };
        const welcome: Message[] = previous.length === 0
            ? [{ id: 'welcome', role: 'ai', text: WELCOME_TEXT, timestamp: formatChatTime() }]
            : [];

        setMessages([...previous, ...welcome, userMessage]);
        setInputValue('');
        setSending(true);
        setWaiting(true);

        const aiId = `ai-${Date.now()}`;
        const controller = new AbortController();
        abortRef.current = controller;

        // Show / update the AI bubble as the reply is typed out
        const typewriter = createTypewriter((shown) => {
            const text = formatFinleyText(shown);
            setWaiting(false);
            setMessages((current) =>
                current.some((m) => m.id === aiId)
                    ? current.map((m) => (m.id === aiId ? { ...m, text } : m))
                    : [...current, { id: aiId, role: 'ai', text, timestamp: formatChatTime() }]
            );
        });

        try {
            let reply: { text: string; session_id?: string; intent?: string };

            try {
                const result = await finleyService.streamMessage(
                    { message, session_id: sessionId, language: 'en' },
                    { onToken: (piece) => typewriter.push(piece), signal: controller.signal }
                );
                await typewriter.finish();
                reply = { text: result.text, session_id: result.session_id, intent: result.metadata?.intent };
            } catch (streamError: any) {
                if (streamError?.name === 'AbortError') {
                    typewriter.cancel();
                    return;
                }
                if (streamError instanceof FinleyStreamError && streamError.started) {
                    // Reply broke off half way — keep what was received
                    await typewriter.finish();
                    reply = { text: typewriter.text };
                } else {
                    // Nothing received (request rejected / stream unavailable) → normal request,
                    // which also handles token refresh and the usual error messages
                    typewriter.cancel();
                    const { data } = await finleyService.sendMessage({
                        message,
                        session_id: sessionId,
                        language: 'en',
                    });
                    reply = { text: data.response, session_id: data.session_id, intent: data.metadata?.intent };
                }
            }

            if (reply.session_id) setSessionId(reply.session_id);
            const finalText = formatFinleyText(reply.text);
            setWaiting(false);
            setMessages((current) =>
                current.some((m) => m.id === aiId)
                    ? current.map((m) => (m.id === aiId ? { ...m, text: finalText, intent: reply.intent } : m))
                    : [...current, { id: aiId, role: 'ai', text: finalText, timestamp: formatChatTime(), intent: reply.intent }]
            );
        } catch (error: any) {
            // handled by errorHandler — put the message back so the user can resend
            typewriter.cancel();
            setWaiting(false);
            setMessages(previous);
            setInputValue(message);

            // 403 = disclosure not (or no longer) accepted on the AI server → show the modal again
            if (error?.statusCode === 403) {
                setAccepted(null);
                await checkDisclosure();
            }
        } finally {
            setSending(false);
            setWaiting(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend(inputValue);
        }
    };

    // ── Derived values ────────────────────────────────────────────────────────

    const userName = user
        ? `${user.firstName} ${user.lastName ? `${user.lastName.charAt(0)}.` : ''}`.trim()
        : '';
    const greeting = `Good ${getGreetingPart()}${userName ? `, ${userName}` : ''}`;

    const questionsAsked = messages.filter((m) => m.role === 'user').length;
    const topicsCovered = new Set(
        messages
            .filter((m) => m.role === 'ai' && m.intent && m.intent !== 'blocked')
            .map((m) => m.intent)
    ).size;

    // ── Disclosure modal (same themed modal as the cancel-subscription one) ───

    const disclosureModal = showDisclosure && disclosure && (
        <div className="stg-modal-overlay">
            <div className="stg-modal" onClick={(e) => e.stopPropagation()}>
                <div className="stg-modal-icon">
                    <FontAwesomeIcon icon={['fas', 'triangle-exclamation']} />
                </div>
                <h3 className="stg-modal-title">Before You Chat With Mr. Finley</h3>
                <p className="stg-modal-text">{disclosure.text}</p>
                <div className="stg-modal-actions">
                    <button
                        type="button"
                        className="stg-modal-btn-secondary"
                        disabled={accepting}
                        onClick={() => router.push('/dashboard')}
                    >
                        Not Now
                    </button>
                    <div style={{ flex: 1 }}>
                        <DefaultButton
                            text="I Understand & Accept"
                            loadingText="Accepting..."
                            loading={accepting}
                            onClick={handleAcceptDisclosure}
                        />
                    </div>
                </div>
            </div>
        </div>
    );

    // ── EMPTY STATE ────────────────────────────────────────────
    if (!hasMessages) {
        return (
            <div className="finley-wrap">
                <div className="finley-empty">

                    {/* Avatar */}
                    <div className="finley-empty-avatar-wrap">
                        <Image
                            src="/assets/img/profile_online.png"
                            alt="Mr. Finley"
                            width={57}
                            height={57}
                            className="finley-empty-avatar"
                        />
                        <span className="finley-empty-dot" />
                    </div>

                    {/* Greeting */}
                    <div className="finley-empty-greeting">
                        <p className="finley-greeting-top max-sm:!text-xl">{greeting}</p>
                        <p className="finley-greeting-bottom max-sm:!text-lg">
                            HOW Can I{' '}
                            <span className="finley-greeting-highlight">Assist You Today?</span>
                        </p>
                    </div>

                    {/* Input box */}
                    <div className="finley-input-box">
                        <textarea
                            className="finley-input"
                            placeholder="Ask me anything about..."
                            rows={2}
                            maxLength={MAX_MESSAGE_LENGTH}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                        />
                        <div className="finley-input-footer">
                            <div className="finley-chips">
                                {QUICK_ACTIONS.map((action) => (
                                    <button key={action.id} className="finley-chip shadow-xs" onClick={() => handleSend(action.label)}>
                                        {action.icon}
                                        {action.label}
                                    </button>
                                ))}
                            </div>
                            <button className="finley-voice-btn-outer" onClick={() => handleSend(inputValue)} disabled={sending} aria-label="Send">
                                <div className="finley-voice-btn">
                                    <MessageSendIcon size={16} />
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Today's Tip */}
                    <div className="finley-tip-section">
                        <p className="finley-tip-label">Today's Tip</p>
                        <div className="finley-tip-card">
                            <FileEditIcon size={16} />
                            <p className="finley-tip-title">Finley Says</p>
                            <p className="finley-tip-text">
                                Invest in yourself; every lesson grows like interest over time.
                            </p>
                        </div>
                    </div>

                </div>
                {disclosureModal}
            </div>
        );
    }

    // ── CHAT STATE ─────────────────────────────────────────────
    return (
        <>
        <DefaultCard className="finley-chat-layout !p-4 max-lg:!grid-cols-1">

            {/* ── Main chat area ────────────────────────────────── */}
            <div className="finley-chat-main">

                {/* Chat header */}
                <div className="finley-chat-header">
                    <div className="finley-chat-header-left">
                        <div className="finley-chat-avatar-wrap">
                            <Image
                                src="/assets/img/profile_online.png"
                                alt="Mr. Finley"
                                width={40}
                                height={40}
                                className="finley-chat-avatar"
                            />
                            <span className="finley-chat-dot" />
                        </div>
                        <div>
                            <p className="finley-chat-name">Mr. Finley</p>
                            <p className="finley-chat-status">Online</p>
                        </div>
                    </div>
                </div>

                {/* Messages */}
                <div ref={messagesRef} className="finley-messages max-sm:!p-3 max-sm:!min-h-[300px]">
                    {messages.map((msg) => (
                        <div key={msg.id}>
                            <div className={`finley-msg-row finley-msg-row--${msg.role}`}>
                                <div className={`finley-msg-bubble finley-msg-bubble--${msg.role} max-sm:!max-w-[88%]`}>
                                    <p className="finley-msg-text" style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                                </div>
                                {msg.role === 'ai' && (
                                    <button className="finley-msg-reaction">😊</button>
                                )}
                            </div>
                            <p className={`finley-msg-time finley-msg-time--${msg.role}`}>
                                {msg.timestamp}
                                {msg.role === 'user' && ' ✓✓'}
                            </p>
                        </div>
                    ))}

                    {/* Mr. Finley is thinking (before the first word) */}
                    {waiting && <FinleyReplySkeleton />}
                </div>

                {/* Suggested questions */}
                <div className="finley-suggested max-sm:!px-3">
                    {SUGGESTED.map((q, i) => (
                        <button key={i} className="finley-suggested-chip" onClick={() => handleSend(q)} disabled={sending}>{q}</button>
                    ))}
                </div>

                {/* Chat input bar */}
                <div className="finley-chat-input-bar max-sm:!px-3 max-sm:!gap-1">
                    <input
                        type="text"
                        className="finley-chat-input min-w-0"
                        placeholder="Send Your Message ..."
                        maxLength={MAX_MESSAGE_LENGTH}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <button className="finley-chat-send-btn" onClick={() => handleSend(inputValue)} disabled={sending} aria-label="Send">
                        <MessageSendIcon size={18} />
                    </button>
                </div>

            </div>

            {/* ── Right sidebar ─────────────────────────────────── */}
            <DefaultCard className="finley-chat-sidebar !p-5">
                <div className='flex flex-col justify-between h-full'>
                    <div>
                        {/* Quick Actions */}
                        <div className="finley-sidebar-section">
                            <p className="finley-sidebar-title">QUICK ACTIONS</p>
                            <div className="finley-sidebar-actions">
                                {QUICK_ACTIONS.map((action) => (
                                    <button key={action.id} className="finley-sidebar-action" onClick={() => handleSend(action.label)} disabled={sending}>
                                        <span className='finley-sidebar-action-icon'>
                                            {action.icon}
                                        </span>
                                        {action.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Today's Tip */}
                        <div className="finley-sidebar-section">
                            <p className="finley-sidebar-title">TODAY'S TIP</p>
                            <div className="finley-sidebar-tip">
                                <p className="finley-sidebar-tip-title">
                                    <StarIcon size={20} />
                                    Finley Says
                                </p>
                                <p className="finley-sidebar-tip-text">
                                    "The best investment you can make is in yourself. Every lesson you complete compounds over time, just like interest!"
                                </p>
                            </div>
                        </div>
                    </div>
                    {/* Session Stats */}
                    <div className="finley-sidebar-section">
                        <p className="finley-sidebar-title">SESSION STATS</p>
                        <div className="finley-sidebar-stats">
                            <div className="finley-sidebar-stat">
                                <span className="finley-sidebar-stat-label">Questions Asked</span>
                                <span className="finley-sidebar-stat-value">{questionsAsked}</span>
                            </div>
                            <div className="finley-sidebar-stat">
                                <span className="finley-sidebar-stat-label">Topics Covered</span>
                                <span className="finley-sidebar-stat-value">{topicsCovered}</span>
                            </div>
                        </div>
                    </div>
                </div>

            </DefaultCard>

        </DefaultCard>
        {disclosureModal}
        </>
    );
};