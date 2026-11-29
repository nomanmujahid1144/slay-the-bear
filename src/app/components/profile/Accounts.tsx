// src/app/components/profile/Accounts.tsx
'use client'

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { DefaultButton } from "../buttons/Default";
import InputField from "@/app/components/fields/Input";
import { userService } from "@/services/user.service";
import { authService } from "@/services/auth.service";
import { stripeService } from "@/services/stripe.service";
import { useAuthStore } from "@/stores/useAuthStore";
import { toast } from '@/utils/toast';
import { LoaderCircleIcon } from "../loader/LoadingCircle";
import type { ChangeEvent, FormEvent } from "react";
import type { UserSubscription } from "@/types";
import type { DeleteAccountInfo } from "@/types/user";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Credentials {
    firstName: string;
    lastName: string;
    email: string;
}

type PlanTier = 'basic' | 'premium';
type PlanPeriod = 'monthly' | 'yearly';

interface PlanOption {
    tier: PlanTier;
    period: PlanPeriod;
    label: string;
    price: string;
    yearlyNote?: string;
}

const PLAN_OPTIONS: PlanOption[] = [
    { tier: 'basic', period: 'monthly', label: 'Basic Monthly', price: '$2.99/mo' },
    { tier: 'basic', period: 'yearly', label: 'Basic Yearly', price: '$2.00/mo', yearlyNote: 'Billed $24/yr' },
    { tier: 'premium', period: 'monthly', label: 'Premium Monthly', price: '$6.99/mo' },
    { tier: 'premium', period: 'yearly', label: 'Premium Yearly', price: '$5.00/mo', yearlyNote: 'Billed $60/yr' },
];

// Rank for determining upgrade vs downgrade
const PLAN_RANK: Record<string, number> = {
    'basic-monthly': 1,
    'basic-yearly': 2,
    'premium-monthly': 3,
    'premium-yearly': 4,
};

// ── Component ──────────────────────────────────────────────────────────────────

export const Accounts = () => {
    const router = useRouter();
    const { user, setUser, clearUser } = useAuthStore();

    const [loading, setLoading] = useState(false);
    const [cancelLoading, setCancelLoading] = useState(false);
    const [reactivateLoading, setReactivateLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [changePlanLoading, setChangePlanLoading] = useState(false);

    const [subscription, setSubscription] = useState<UserSubscription | null>(null);
    const [credentials, setCredentials] = useState<Credentials>({ firstName: '', lastName: '', email: '' });

    const [showPlanChange, setShowPlanChange] = useState(false);
    const [selectedTier, setSelectedTier] = useState<PlanTier>('premium');
    const [selectedPeriod, setSelectedPeriod] = useState<PlanPeriod>('yearly');

    // For cancel subscription
    const [showCancelModal, setShowCancelModal] = useState(false);

    // For delete account
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteInfoLoading, setDeleteInfoLoading] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deletePassword, setDeletePassword] = useState('');
    const [showDeletePassword, setShowDeletePassword] = useState(false);
    const [deleteInfo, setDeleteInfo] = useState<DeleteAccountInfo | null>(null);

    // ── Data fetching ─────────────────────────────────────────────────────────

    const getUserData = async () => {
        try {
            const { data } = await userService.getProfile();
            const u = data.data;
            setCredentials({ firstName: u.firstName, lastName: u.lastName, email: u.email });
        } catch {
            setCredentials({ firstName: '', lastName: '', email: '' });
        }
    };

    const getSubscriptionData = async () => {
        try {
            const { data } = await userService.getSubscription();
            setSubscription(data.data);
        } catch {
            // silentOn404 suppresses toast — free users simply have no subscription
            setSubscription(null);
        }
    };

    useEffect(() => {
        getUserData();
        getSubscriptionData();
    }, []);

    // Pre-select the opposite tier when the panel opens
    useEffect(() => {
        if (showPlanChange && subscription) {
            const otherTier = subscription.plan === 'premium' ? 'basic' : 'premium';
            setSelectedTier(otherTier as PlanTier);
            setSelectedPeriod(subscription.period as PlanPeriod);
        }
    }, [showPlanChange]);

    // ── Handlers ──────────────────────────────────────────────────────────────

    const onChange = (e: ChangeEvent<HTMLInputElement>) =>
        setCredentials(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleUpdateProfile = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        try {
            await userService.updateProfile({ firstName: credentials.firstName, lastName: credentials.lastName });
            toast.success('Profile updated successfully!');
            if (user) setUser({ ...user, ...credentials });
        } catch {
            // handled by errorHandler
        } finally {
            setLoading(false);
        }
    };

    const handleRecoverPassword = async (e: FormEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setPasswordLoading(true);
        try {
            await authService.forgotPassword({ email: credentials.email });
            toast.success('Password reset link sent to your email!');
        } catch {
            // handled by errorHandler
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleCancelSubscription = async () => {
        setCancelLoading(true);
        try {
            await stripeService.cancelSubscription();
            toast.success('Subscription will be canceled at the end of the billing period.');
            setShowCancelModal(false);
            getSubscriptionData();
        } catch {
            // handled by errorHandler
        } finally {
            setCancelLoading(false);
        }
    };

    const handleReactivateSubscription = async () => {
        setReactivateLoading(true);
        try {
            await stripeService.reactivateSubscription();
            toast.success('Subscription reactivated successfully!');
            getSubscriptionData();
        } catch {
            // handled by errorHandler
        } finally {
            setReactivateLoading(false);
        }
    };

    const handleChangePlan = async () => {
        if (!subscription) return;
        const currentKey = `${subscription.plan}-${subscription.period}`;
        const newKey = `${selectedTier}-${selectedPeriod}`;
        if (currentKey === newKey) {
            toast.error(`You are already on the ${selectedTier} ${selectedPeriod} plan.`);
            return;
        }
        setChangePlanLoading(true);
        try {
            const { data } = await stripeService.changePlan({ planType: selectedTier, period: selectedPeriod });
            toast.success(data.data.message);
            setShowPlanChange(false);
            getSubscriptionData();
        } catch {
            // handled by errorHandler
        } finally {
            setChangePlanLoading(false);
        }
    };

    const handleOpenDeleteModal = async () => {
        setDeletePassword('');
        setShowDeletePassword(false);
        setDeleteInfo(null);
        setDeleteInfoLoading(true);
        try {
            const { data } = await userService.getDeleteAccountInfo();
            setDeleteInfo(data.data);
        } catch {
            // handled by errorHandler — still let the user continue
        } finally {
            setDeleteInfoLoading(false);
            setShowDeleteModal(true);
        }
    };

    const handleCloseDeleteModal = () => {
        if (deleteLoading) return;
        setShowDeleteModal(false);
        setDeletePassword('');
    };

    const handleDeleteAccount = async () => {
        if (!deletePassword) return;
        setDeleteLoading(true);
        try {
            await userService.deleteAccount({ password: deletePassword });
            toast.success('Your account has been permanently deleted.');
            setShowDeleteModal(false);
            clearUser();
            router.replace('/');
        } catch {
            // handled by errorHandler (wrong password etc.) — keep the modal open
        } finally {
            setDeleteLoading(false);
        }
    };

    // ── Helpers ───────────────────────────────────────────────────────────────

    const getChangeType = (): 'upgrade' | 'downgrade' | 'same' => {
        if (!subscription) return 'same';
        const currentRank = PLAN_RANK[`${subscription.plan}-${subscription.period}`] ?? 0;
        const newRank = PLAN_RANK[`${selectedTier}-${selectedPeriod}`] ?? 0;
        if (newRank === currentRank) return 'same';
        return newRank > currentRank ? 'upgrade' : 'downgrade';
    };

    // ── Render ────────────────────────────────────────────────────────────────

    if (!user) {
        return <div className="profile-section-loader"><LoaderCircleIcon /></div>;
    }

    const hasSubscription = subscription && (subscription.plan === 'basic' || subscription.plan === 'premium');
    const currentKey = subscription ? `${subscription.plan}-${subscription.period}` : '';
    const changeType = getChangeType();

    return (
        <div className="stg-wrap">

            {/* ── Page intro ───────────────────────────────────────────── */}
            <div className="stg-page-head">
                <h1 className="stg-page-title max-sm:!text-2xl">Account</h1>
                <p className="stg-page-sub">Manage your profile, security and subscription</p>
            </div>

            {/* ── Profile Information ──────────────────────────────────── */}
            <div className="stg-card">
                <div className="stg-card-head max-sm:!px-4">
                    <div className="stg-card-icon">
                        <FontAwesomeIcon icon={['fas', 'user']} />
                    </div>
                    <div>
                        <h2 className="stg-card-title">Profile Information</h2>
                        <p className="stg-card-desc">Update your name and personal details</p>
                    </div>
                </div>
                <form onSubmit={handleUpdateProfile}>
                    <div className="stg-card-body max-sm:!px-4">
                        <div className="row">
                            <div className="col-md-6">
                                <InputField required label="First Name" id="firstName" type="text"
                                    value={credentials.firstName} onChange={onChange}
                                    placeholder="First Name" isVisible={false} />
                            </div>
                            <div className="col-md-6">
                                <InputField required label="Last Name" id="lastName" type="text"
                                    value={credentials.lastName} onChange={onChange}
                                    placeholder="Last Name" isVisible={false} />
                            </div>
                            <div className="col-md-12">
                                <InputField required label="Email Address" id="email" type="email"
                                    value={credentials.email} onChange={onChange}
                                    placeholder="Email" disabled isVisible={false} />
                            </div>
                        </div>
                    </div>
                    <div className="stg-card-foot max-sm:!px-4">
                        <DefaultButton type="submit" text="Save Changes" loadingText="Saving..."
                            loading={loading} disabled={loading} />
                    </div>
                </form>
            </div>

            {/* ── Password ─────────────────────────────────────────────── */}
            <div className="stg-card">
                <div className="stg-card-head max-sm:!px-4">
                    <div className="stg-card-icon">
                        <FontAwesomeIcon icon={['fas', 'lock']} />
                    </div>
                    <div>
                        <h2 className="stg-card-title">Password</h2>
                        <p className="stg-card-desc">We&apos;ll send a reset link to your email address</p>
                    </div>
                </div>
                <div className="stg-card-foot max-sm:!px-4">
                    <DefaultButton type="button" text="Send Reset Link" loadingText="Sending..."
                        loading={passwordLoading} disabled={passwordLoading}
                        onClick={handleRecoverPassword} />
                </div>
            </div>

            {/* ── Subscription ─────────────────────────────────────────── */}
            {hasSubscription && (
                <div className="stg-card">
                    <div className="stg-card-head max-sm:!px-4">
                        <div className="stg-card-icon stg-card-icon--gold">
                            <FontAwesomeIcon icon={['fas', 'crown']} />
                        </div>
                        <div>
                            <h2 className="stg-card-title">Subscription</h2>
                            <p className="stg-card-desc">Manage your active plan</p>
                        </div>
                    </div>

                    <div className="stg-card-body max-sm:!px-4">

                        {/* Current plan summary */}
                        <div className="stg-plan-summary">
                            <div className="stg-plan-cell">
                                <span className="stg-plan-label">Current Plan</span>
                                <span className={`stg-plan-badge stg-plan-badge--${subscription!.plan}`}>
                                    <FontAwesomeIcon icon={['fas', subscription!.plan === 'premium' ? 'crown' : 'shield-halved']} />
                                    {subscription!.plan.charAt(0).toUpperCase() + subscription!.plan.slice(1)}
                                    <em>· {subscription!.period}</em>
                                </span>
                            </div>
                            <div className="stg-plan-cell">
                                <span className="stg-plan-label">Start Date</span>
                                <span className="stg-plan-value">
                                    {new Date(subscription!.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                            </div>
                            <div className="stg-plan-cell">
                                <span className="stg-plan-label">Renews / Ends</span>
                                <span className="stg-plan-value">
                                    {new Date(subscription!.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                            </div>
                        </div>

                        {/* Pending downgrade notice */}
                        {subscription!.pendingDowngrade && (
                            <div className="stg-notice stg-notice--warning">
                                <FontAwesomeIcon icon={['fas', 'clock']} />
                                <div>
                                    <strong>Downgrade Scheduled</strong>
                                    <p>
                                        Your plan will change to{' '}
                                        <strong>
                                            {subscription!.pendingDowngrade.plan.charAt(0).toUpperCase() + subscription!.pendingDowngrade.plan.slice(1)}{' '}
                                            {subscription!.pendingDowngrade.period.charAt(0).toUpperCase() + subscription!.pendingDowngrade.period.slice(1)}
                                        </strong>{' '}
                                        on {new Date(subscription!.pendingDowngrade.effectiveDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.
                                        You have full access until then.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Cancellation notice */}
                        {subscription!.cancelAtPeriodEnd && (
                            <div className="stg-notice stg-notice--danger">
                                <FontAwesomeIcon icon={['fas', 'triangle-exclamation']} />
                                <div>
                                    <strong>Subscription Canceling</strong>
                                    <p>
                                        Your subscription will end on{' '}
                                        <strong>
                                            {new Date(subscription!.endDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                                        </strong>. You have full access until then.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Plan change panel */}
                        {showPlanChange && (
                            <div className="stg-plan-change">
                                <p className="stg-plan-change-title">Select a new plan</p>

                                <div className="stg-plan-options">
                                    {PLAN_OPTIONS.map((opt) => {
                                        const key = `${opt.tier}-${opt.period}`;
                                        const isCurrent = key === currentKey;
                                        const isSelected = key === `${selectedTier}-${selectedPeriod}`;
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                disabled={isCurrent}
                                                onClick={() => { setSelectedTier(opt.tier); setSelectedPeriod(opt.period); }}
                                                className={`stg-plan-option ${isSelected ? 'stg-plan-option--selected' : ''} ${isCurrent ? 'stg-plan-option--current' : ''}`}
                                            >
                                                <span className="stg-plan-option-label">{opt.label}</span>
                                                <span className="stg-plan-option-price">{opt.price}</span>
                                                {opt.yearlyNote && <span className="stg-plan-option-note">{opt.yearlyNote}</span>}
                                                {isCurrent && <span className="stg-plan-option-tag">Current</span>}
                                            </button>
                                        );
                                    })}
                                </div>

                                {changeType !== 'same' && (
                                    <p className={`stg-plan-hint stg-plan-hint--${changeType}`}>
                                        <FontAwesomeIcon icon={['fas', changeType === 'upgrade' ? 'arrow-up' : 'arrow-down']} />
                                        {changeType === 'upgrade'
                                            ? 'Upgrade — charged immediately with proration.'
                                            : 'Downgrade — takes effect at end of your current billing period.'}
                                    </p>
                                )}

                                <div className="stg-actions">
                                    <DefaultButton
                                        type="button"
                                        text={changeType === 'upgrade' ? 'Confirm Upgrade' : changeType === 'downgrade' ? 'Confirm Downgrade' : 'Select a different plan'}
                                        loadingText="Changing plan..."
                                        loading={changePlanLoading}
                                        disabled={changePlanLoading || changeType === 'same'}
                                        onClick={handleChangePlan}
                                    />
                                    <DefaultButton
                                        type="button" text="Cancel" loadingText=""
                                        disabled={changePlanLoading}
                                        onClick={() => setShowPlanChange(false)}
                                    />
                                </div>
                            </div>
                        )}

                        {/* Main actions */}
                        {!showPlanChange && (
                            <div className="stg-actions">
                                <DefaultButton
                                    type="button" text="Change Plan" loadingText=""
                                    disabled={cancelLoading || reactivateLoading || !!subscription?.pendingDowngrade || subscription?.cancelAtPeriodEnd}
                                    onClick={() => setShowPlanChange(true)} />
                                {subscription?.cancelAtPeriodEnd ? (
                                    <DefaultButton
                                        type="button" text="Reactivate" loadingText="Reactivating..."
                                        loading={reactivateLoading} disabled={cancelLoading || reactivateLoading}
                                        onClick={handleReactivateSubscription} />
                                ) : (
                                    <button
                                        type="button"
                                        className="stg-btn-danger"
                                        disabled={cancelLoading || reactivateLoading}
                                        onClick={() => setShowCancelModal(true)}
                                    >
                                        {cancelLoading ? 'Canceling...' : 'Cancel Subscription'}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="stg-card-foot stg-card-foot--note max-sm:!px-4">
                        <FontAwesomeIcon icon={['fas', 'circle-info']} />
                        Canceling keeps access active until the end of your current billing period.
                    </div>
                </div>
            )}
            {/* ── Delete Account ───────────────────────────────────────── */}
            <div className="stg-card">
                <div className="stg-card-head max-sm:!px-4">
                    <div className="stg-card-icon">
                        <FontAwesomeIcon icon={['fas', 'triangle-exclamation']} />
                    </div>
                    <div>
                        <h2 className="stg-card-title">Delete Account</h2>
                        <p className="stg-card-desc">Permanently delete your account and all of your data</p>
                    </div>
                </div>
                <div className="stg-card-foot max-sm:!px-4">
                    <button
                        type="button"
                        className="stg-btn-danger"
                        disabled={deleteInfoLoading}
                        onClick={handleOpenDeleteModal}
                    >
                        {deleteInfoLoading ? 'Loading...' : 'Delete Account'}
                    </button>
                </div>
            </div>

            {/* ── Cancel confirmation modal ────────────────────────────── */}
            {showCancelModal && (
                <div className="stg-modal-overlay" onClick={() => !cancelLoading && setShowCancelModal(false)}>
                    <div className="stg-modal max-sm:!p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="stg-modal-icon">
                            <FontAwesomeIcon icon={['fas', 'triangle-exclamation']} />
                        </div>
                        <h3 className="stg-modal-title">Cancel Subscription?</h3>
                        <p className="stg-modal-text">
                            You&apos;ll keep full access until the end of your current billing period
                            {subscription?.endDate && (
                                <> — <strong>{new Date(subscription.endDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</strong></>
                            )}. After that, your plan will downgrade to Free.
                        </p>
                        <div className="stg-modal-actions max-sm:!flex-col">
                            <button
                                type="button"
                                className="stg-modal-btn-secondary"
                                disabled={cancelLoading}
                                onClick={() => setShowCancelModal(false)}
                            >
                                Keep Subscription
                            </button>
                            <button
                                type="button"
                                className="stg-modal-btn-danger"
                                disabled={cancelLoading}
                                onClick={handleCancelSubscription}
                            >
                                {cancelLoading ? 'Canceling...' : 'Yes, Cancel'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Delete account confirmation modal ────────────────────── */}
            {showDeleteModal && (
                <div className="stg-modal-overlay" onClick={handleCloseDeleteModal}>
                    <div className="stg-modal max-sm:!p-5" onClick={(e) => e.stopPropagation()}>
                        <div className="stg-modal-icon">
                            <FontAwesomeIcon icon={['fas', 'triangle-exclamation']} />
                        </div>
                        <h3 className="stg-modal-title">Delete Account?</h3>
                        <p className="stg-modal-text">
                            This is permanent and cannot be undone. Your profile, learning progress, XP,
                            badges, quiz history and calculator history will be deleted, and you will be
                            signed out everywhere.
                        </p>

                        {deleteInfo?.hasStripeSubscription && (
                            <p className="stg-modal-text">
                                <strong>Your active subscription will be canceled immediately</strong> and
                                you will lose access right away. No refund is issued for the unused
                                part of your billing period.
                            </p>
                        )}

                        {deleteInfo?.hasIapSubscription && (
                            <p className="stg-modal-text">
                                <strong>
                                    You have an active {deleteInfo.iapPlatform === 'android' ? 'Google Play' : 'App Store'} subscription.
                                </strong>{' '}
                                Deleting your account does not cancel it. Please cancel it in your{' '}
                                {deleteInfo.iapPlatform === 'android' ? 'Google Play' : 'App Store'} settings
                                to avoid being charged again.
                            </p>
                        )}

                        <div className="stg-modal-field">
                            <InputField
                                extra="position-relative"
                                label="Enter your password to confirm"
                                required
                                id="deletePassword"
                                type={showDeletePassword ? 'text' : 'password'}
                                value={deletePassword}
                                onChange={(e) => setDeletePassword(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleDeleteAccount(); }}
                                placeholder="Password"
                                isVisible={true}
                                isPasswordVisible={() => setShowDeletePassword((p) => !p)}
                            />
                        </div>

                        <div className="stg-modal-actions max-sm:!flex-col">
                            <button
                                type="button"
                                className="stg-modal-btn-secondary"
                                disabled={deleteLoading}
                                onClick={handleCloseDeleteModal}
                            >
                                Keep My Account
                            </button>
                            <button
                                type="button"
                                className="stg-modal-btn-danger"
                                disabled={deleteLoading || !deletePassword}
                                onClick={handleDeleteAccount}
                            >
                                {deleteLoading ? 'Deleting...' : 'Delete My Account'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};