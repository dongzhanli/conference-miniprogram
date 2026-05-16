module.exports = {
  success: (data = null, message = 'success') => ({ code: 0, message, data }),
  error: (message = 'error', code = -1, data = null) => ({ code, message, data }),
};
