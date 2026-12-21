/**
 * Parses the named request parts with Zod. Output goes on req.validated because
 * Express 5 makes req.query read-only.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    req.validated = {};
    for (const [part, schema] of Object.entries(schemas)) {
      req.validated[part] = schema.parse(req[part] ?? {});
    }
    next();
  };
}
