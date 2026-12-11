/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AdjustmentDto } from './AdjustmentDto';
import type { ApiResponseIssue } from './ApiResponseIssue';
export type ApiResponseAdjustmentDto = {
    content?: AdjustmentDto;
    /**
     * Included for backwards compatibility. Use 'errors' instead.
     * @deprecated
     */
    developerMessage?: string;
    errors: Array<ApiResponseIssue>;
    hasContent: boolean;
    hasErrors: boolean;
    hasWarnings: boolean;
    status: number;
    success: boolean;
    /**
     * Included for backwards compatibility. Use 'errors' instead.
     * @deprecated
     */
    userMessage?: string;
    warnings: Array<ApiResponseIssue>;
};

