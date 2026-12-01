const mongoose = require('mongoose');
const { withId } = require('./_base');

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, index: true },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

withId(companySchema);

module.exports = mongoose.model('Company', companySchema);
