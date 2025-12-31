import mongoose from 'mongoose';
import Video from './Modals/video.js';
import User from './Modals/Auth.js';

async function createTestData() {
  try {
    await mongoose.connect('mongodb://localhost:27017/youtube');

    // Create a test user
    const testUser = new User({
      email: 'test@example.com',
      name: 'Test User',
      channelname: 'TestChannel'
    });
    await testUser.save();
    console.log('Test user created:', testUser._id);

    // Create a test video
    const testVideo = new Video({
      videotitle: 'Test Video',
      description: 'A test video for download functionality',
      filePath: 'test-video.mp4',
      thumbnail: 'test-thumbnail.jpg',
      uploader: testUser._id
    });
    await testVideo.save();
    console.log('Test video created:', testVideo._id);

    console.log('Test data created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error creating test data:', error);
    process.exit(1);
  }
}

createTestData();
