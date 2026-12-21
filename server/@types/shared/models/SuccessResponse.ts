/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ApiResponseAdjustmentDto } from './ApiResponseAdjustmentDto';
import type { ApiResponseCreatedAppointmentDto } from './ApiResponseCreatedAppointmentDto';
import type { ApiResponseUnit } from './ApiResponseUnit';
export type SuccessResponse = (ApiResponseUnit & {
    content?: any;
    /**
     * Included for backwards compatibility. Use 'errors' instead.
     * @deprecated
     */
    developerMessage?: string | null;
    /**
     * Included for backwards compatibility. Use 'errors' instead.
     * @deprecated
     */
    userMessage?: string | null;
} & ApiResponseAdjustmentDto & ApiResponseCreatedAppointmentDto);

