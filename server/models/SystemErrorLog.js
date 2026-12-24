const mongoose = require('mongoose');

const systemErrorLogSchema = new mongoose.Schema(
  {
    method: { type: String, default: 'GET' },
    path: { type: String, default: '' },
    statusCode: { type: Number, default: 500 },
    message: { type: String, required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

systemErrorLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('SystemErrorLog', systemErrorLogSchema);
