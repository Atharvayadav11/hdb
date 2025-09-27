const Complaint = require('../models/complaint');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI('AIzaSyAX3s_0lXXZfbsM_qL7pUc7BO17pgK5PhA');

exports.submitComplaint = async (req, res) => {
  try {
    console.log('Received complaint submission:', req.body);
    console.log('File:', req.file);

    const { category, description, anonymous, location } = req.body;
    const imagePath = req.file ? req.file.path : '';

    console.log('Analyzing complaint with Gemini...');
    const geminiAnalysis = await analyzeComplaintWithGemini(description, imagePath);
    console.log('Gemini analysis result:', geminiAnalysis);

    // Save the complaint to the database
    const complaint = new Complaint({
      category,
      description,
      anonymous: anonymous === 'true',
      image: imagePath,
      location: JSON.parse(location),  // Parse the location string to JSON
      geminiAnalysis,
    });

    console.log('Saving complaint to database...');
    await complaint.save();
    console.log('Complaint saved successfully');

    res.status(201).json({ message: 'Complaint registered successfully', complaint });
  } catch (error) {
    console.error('Error submitting complaint:', error);
    res.status(500).json({
      message: 'Error submitting complaint',
      error: error.message,
      stack: error.stack,
    });
  }
};

async function analyzeComplaintWithGemini(description, imagePath) {
  try {
    console.log('Initializing Gemini model...');
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    let imageData = null;
    if (imagePath && fs.existsSync(imagePath)) {
      console.log('Reading image file:', imagePath);
      const imageBuffer = fs.readFileSync(imagePath);
      const mimeType = path.extname(imagePath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
      imageData = {
        inlineData: {
          data: imageBuffer.toString('base64'),
          mimeType: mimeType,
        },
      };
    }

    // Construct the prompt for Gemini API
    const prompt = `Analyze this complaint and provide a detailed analysis:
    Description: ${description}

    Please provide:
    1. A detailed description of what you see in the image (if provided)
    2. Whether the image matches the description given
    3. Assessment of the complaint's authenticity and seriousness
    4. Priority level: Low Priority, Medium Priority, High Priority, or Very High Priority
    5. Any additional relevant details or insights

    IMPORTANT: Respond ONLY with a valid JSON object in this exact format:
    {
      "imageDescription": "detailed description of the image",
      "descriptionMatch": "yes/no/partial with explanation",
      "incidentLevel": "Low Priority/Medium Priority/High Priority/Very High Priority",
      "additionalDetails": "any additional insights or recommendations"
    }`;

    console.log('Sending request to Gemini API...');
    const parts = [prompt];
    if (imageData) {
      parts.push(imageData);
    }
    
    const result = await model.generateContent(parts);

    // Check if result and response are valid
    if (!result || !result.response) {
      throw new Error('Invalid response from Gemini API');
    }

    const responseText = await result.response.text();
    console.log('Gemini API response:', responseText);

    // Clean up the response text
    let cleanResponse = responseText.replace(/```json\s*|\s*```/g, '').trim();
    
    // Try to find JSON in the response
    const jsonMatch = cleanResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanResponse = jsonMatch[0];
    }

    try {
      const parsedResponse = JSON.parse(cleanResponse);
      console.log('Successfully parsed Gemini response:', parsedResponse);
      return parsedResponse;
    } catch (jsonError) {
      console.error('Error parsing Gemini API response:', jsonError);
      console.error('Raw response:', responseText);
      
      // Return a fallback analysis
      return {
        imageDescription: imagePath ? "Image analysis failed" : "No image provided",
        descriptionMatch: "Unable to determine",
        incidentLevel: "Medium Priority",
        additionalDetails: "AI analysis failed, manual review required"
      };
    }
  } catch (error) {
    console.error('Error in Gemini analysis:', error);
    return {
      imageDescription: imagePath ? "Image analysis failed" : "No image provided",
      descriptionMatch: "Unable to determine",
      incidentLevel: "Medium Priority",
      additionalDetails: `AI analysis error: ${error.message}`
    };
  }
}

