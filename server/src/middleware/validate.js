import { AppError } from '../utils/errors.js';

export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    const validated = {
      body: req.body,
      query: req.query,
      params: req.params,
    };
    const issues = [];

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'params', path: i.path.join('.'), message: i.message })));
      } else {
        validated.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'query', path: i.path.join('.'), message: i.message })));
      } else {
        validated.query = result.data;
      }
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'body', path: i.path.join('.'), message: i.message })));
      } else {
        validated.body = result.data;
      }
    }

    if (issues.length > 0) {
      return next(new AppError('Validation failed', 400, issues));
    }

    req.validated = validated;
    return next();
  };
}
