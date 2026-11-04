// src/services/finley.service.ts
// Mr. Finley is relayed from the AI server — responses are NOT wrapped in
// ApiResponse<T>, so the payload is read straight from `data`.

import axiosInstance from '@/utils/axiosInstance';
import { API_CONFIG } from '@/config/api.config';
import type {
    FinleyChatRequest,
    FinleyChatResponse,
    FinleyDisclosure,
    FinleyDisclosureStatus,
    AcceptDisclosureRequest,
    AcceptDisclosureResponse,
} from '@/types/finley';

export const finleyService = {

    // POST /api/finley/chat
    // LLM replies can take longer than the default 30s timeout
    sendMessage: (data: FinleyChatRequest) =>
        axiosInstance.post<FinleyChatResponse>(
            API_CONFIG.ENDPOINTS.FINLEY.CHAT,
            data,
            { timeout: 60000 }
        ),

    // GET /api/finley/disclosure (public)
    getDisclosure: () =>
        axiosInstance.get<FinleyDisclosure>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE
        ),

    // GET /api/finley/disclosure/status
    getDisclosureStatus: () =>
        axiosInstance.get<FinleyDisclosureStatus>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE_STATUS
        ),

    // POST /api/finley/disclosure/accept
    acceptDisclosure: (data: AcceptDisclosureRequest) =>
        axiosInstance.post<AcceptDisclosureResponse>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE_ACCEPT,
            data
        ),
};