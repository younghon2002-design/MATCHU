export class AppError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badInput = (message, details) => new AppError(400, 'BAD_INPUT', message, details);
export const unauthorized = (code = 'UNAUTHORIZED', message = '로그인이 필요합니다.') =>
  new AppError(401, code, message);
export const forbidden = (code = 'FORBIDDEN', message = '이 작업을 수행할 권한이 없습니다.') =>
  new AppError(403, code, message);
export const notFound = (target = '대상') =>
  new AppError(404, 'NOT_FOUND', `${target}을(를) 찾을 수 없습니다.`);
export const conflict = (code = 'CONFLICT', message = '현재 상태에서는 요청을 처리할 수 없습니다.') =>
  new AppError(409, code, message);
