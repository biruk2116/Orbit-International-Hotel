class ApiResponse {
  static success(res, data = {}, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  static created(res, data = {}, message = 'Created successfully') {
    return res.status(201).json({
      success: true,
      message,
      data,
    });
  }

  static paginated(res, items, total, page, limit, message = 'Success', extra = {}) {
    const currentPage = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    return res.status(200).json({
      success: true,
      message,
      data: items,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage) || 1,
      },
      ...extra,
    });
  }

  static error(res, message = 'Bad request', statusCode = 400, errors = null) {
    const payload = { success: false, message };
    if (errors) payload.errors = errors;
    return res.status(statusCode).json(payload);
  }

  static unauthorized(res, message = 'Authentication required') {
    return res.status(401).json({ success: false, message });
  }

  static forbidden(res, message = 'Insufficient permissions') {
    return res.status(403).json({ success: false, message });
  }

  static notFound(res, message = 'Resource not found') {
    return res.status(404).json({ success: false, message });
  }
}

module.exports = ApiResponse;
