const express = require('express');
const router = express.Router();
const FIR = require('../models/fir');

// Get all FIRs with optional filtering
router.get('/', async (req, res) => {
  try {
    const { district, year, page = 1, limit = 10 } = req.query;
    
    // Build filter object
    const filter = {};
    if (district) filter.district = district;
    if (year) filter.year = parseInt(year);
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Fetch data with pagination
    const firs = await FIR.find(filter)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ registrationDate: -1 });
    
    // Get total count for pagination
    const totalCount = await FIR.countDocuments(filter);
    const totalPages = Math.ceil(totalCount / parseInt(limit));
    
    res.json({
      data: firs,
      totalCount,
      totalPages,
      currentPage: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching FIRs:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get FIRs by district
router.get('/district/:district', async (req, res) => {
  try {
    const { district } = req.params;
    const { year, page = 1, limit = 10 } = req.query;
    
    // Build filter object
    const filter = { district };
    if (year) filter.year = parseInt(year);
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Fetch data with pagination
    const firs = await FIR.find(filter)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ registrationDate: -1 });
    
    // Get total count for pagination
    const totalCount = await FIR.countDocuments(filter);
    const totalPages = Math.ceil(totalCount / parseInt(limit));
    
    res.json({
      data: firs,
      totalCount,
      totalPages,
      currentPage: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching FIRs by district:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get FIRs by year
router.get('/year/:year', async (req, res) => {
  try {
    const { year } = req.params;
    const { district, page = 1, limit = 10 } = req.query;
    
    // Build filter object
    const filter = { year: parseInt(year) };
    if (district) filter.district = district;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Fetch data with pagination
    const firs = await FIR.find(filter)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ registrationDate: -1 });
    
    // Get total count for pagination
    const totalCount = await FIR.countDocuments(filter);
    const totalPages = Math.ceil(totalCount / parseInt(limit));
    
    res.json({
      data: firs,
      totalCount,
      totalPages,
      currentPage: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching FIRs by year:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get statistics
router.get('/stats', async (req, res) => {
  try {
    const totalFirs = await FIR.countDocuments();
    const firsByYear = await FIR.aggregate([
      {
        $group: {
          _id: '$year',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    const firsByDistrict = await FIR.aggregate([
      {
        $group: {
          _id: '$district',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    
    res.json({
      totalFirs,
      firsByYear,
      topDistricts: firsByDistrict
    });
  } catch (error) {
    console.error('Error fetching FIR statistics:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
