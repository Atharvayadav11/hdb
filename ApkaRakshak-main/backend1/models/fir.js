const mongoose = require('mongoose');

const firSchema = new mongoose.Schema({
  srNo: {
    type: Number,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  district: {
    type: String,
    required: true
  },
  policeStation: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  firNumber: {
    type: String,
    required: true
  },
  registrationDate: {
    type: String,
    required: true
  },
  firNoWithYear: {
    type: String,
    required: true
  },
  sections: {
    type: String,
    required: true
  },
  hasDownloadButton: {
    type: Boolean,
    default: false
  },
  coordinates: {
    lat: {
      type: Number,
      required: true
    },
    lng: {
      type: Number,
      required: true
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FIR', firSchema);
