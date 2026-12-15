export function errorHandler(err, req, res, next) {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map(e => e.message).join(', ') });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid record ID' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
}
