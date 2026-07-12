export interface SuccessResponse<T = undefined> {
  status: boolean;
  message?: string;
  data?: T;
}

export interface ErrorResponse {
  status: false;
  message: string;
  errors?: Record<string, string[]>;
}
