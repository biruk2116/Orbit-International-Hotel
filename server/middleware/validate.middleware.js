const ApiResponse = require('../utils/ApiResponse');

const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const details = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/['"]/g, ''),
    }));
    return ApiResponse.error(res, details[0]?.message || 'Validation failed', 400, details);
  }

  req[source] = value;
  next();
};

module.exports = { validate };
