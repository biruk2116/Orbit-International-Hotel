const ContactMessage = require('../models/ContactMessage');
const ApiResponse = require('../utils/ApiResponse');

const sendContactMessage = async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    const msg = await ContactMessage.create({ name, email, phone, subject, message });
    ApiResponse.created(res, { message: msg }, 'Thank you for contacting Orbit International Hotel. Our concierge will respond shortly.');
  } catch (error) {
    next(error);
  }
};

const getAllMessages = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 15 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const pageNum = parseInt(page, 10) || 1;
    const perPage = parseInt(limit, 10) || 15;
    const total = await ContactMessage.countDocuments(filter);
    const messages = await ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage);
    ApiResponse.paginated(res, messages, total, pageNum, perPage);
  } catch (error) {
    next(error);
  }
};

const updateMessageStatus = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    const msg = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      {
        status,
        adminNote,
        ...(status === 'replied' ? { repliedAt: new Date(), repliedBy: req.user._id } : {}),
      },
      { new: true }
    );
    if (!msg) return ApiResponse.notFound(res, 'Message not found.');
    ApiResponse.success(res, { message: msg }, 'Inquiry updated.');
  } catch (error) {
    next(error);
  }
};

module.exports = { sendContactMessage, getAllMessages, updateMessageStatus };
