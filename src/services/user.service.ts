// src/services/user.service.ts
// getSubscription uses silentOn404 — free users have no subscription, that's fine

import axiosInstance from '@/utils/axiosInstance';
import { API_CONFIG } from '@/config/api.config';
import type { ApiResponse } from '@/types';
import type {
    UserProfile,
    UserSubscription,
    UserBillingEntry,
    UpdateProfileRequest,
    DeleteAccountRequest,
    DeleteAccountInfo,
    DeleteAccountResult,
} from '@/types/user';

export const userService = {
    getProfile: (silent = false) =>
        axiosInstance.get<ApiResponse<UserProfile>>(
            API_CONFIG.ENDPOINTS.USERS.PROFILE,
            silent ? ({ silentAuth: true } as any) : undefined
        ),

    updateProfile: (data: UpdateProfileRequest) =>
        axiosInstance.put<ApiResponse<void>>(
            API_CONFIG.ENDPOINTS.USERS.PROFILE,
            data
        ),

    getSubscription: () =>
        axiosInstance.get<ApiResponse<UserSubscription>>(
            API_CONFIG.ENDPOINTS.USERS.SUBSCRIPTION,
            { silentOn404: true } as any
        ),

    getBilling: () =>
        axiosInstance.get<ApiResponse<UserBillingEntry[]>>(
            API_CONFIG.ENDPOINTS.USERS.BILLING
        ),

    // GET /api/users/delete-account/info
    // Which subscriptions are affected — used for the warning in the confirm modal
    getDeleteAccountInfo: () =>
        axiosInstance.get<ApiResponse<DeleteAccountInfo>>(
            API_CONFIG.ENDPOINTS.USERS.DELETE_ACCOUNT_INFO
        ),

    // POST /api/users/delete-account
    // Permanently deletes the account — password required
    deleteAccount: (data: DeleteAccountRequest) =>
        axiosInstance.post<ApiResponse<DeleteAccountResult>>(
            API_CONFIG.ENDPOINTS.USERS.DELETE_ACCOUNT,
            data
        ),
};