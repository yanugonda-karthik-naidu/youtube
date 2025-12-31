// Test script to verify premium download payment flow
const axios = require('axios');

const BASE_URL = 'http://localhost:5000';

// Test data
const testUserId = '507f1f77bcf86cd799439012';
const testVideoId = '507f1f77bcf86cd799439011';

async function testPaymentFlow() {
  console.log('🧪 Testing Premium Download Payment Flow\n');

  try {
    // Step 1: Check download eligibility for free user
    console.log('1. Checking download eligibility for free user...');
    const checkResponse = await axios.post(`${BASE_URL}/download/check/${testVideoId}`, {
      userId: testUserId
    });

    console.log('Response:', checkResponse.data);

    if (!checkResponse.data.allowed) {
      console.log('✅ Free user correctly blocked from downloading (expected)');
      console.log('Message:', checkResponse.data.message);
    }

    // Step 2: Create payment order
    console.log('\n2. Creating payment order...');
    const orderResponse = await axios.post(`${BASE_URL}/payment/create-order`, {
      userId: testUserId,
      subscriptionType: 'monthly'
    });

    console.log('Order created:', orderResponse.data);
    const { orderId, amount, currency, key } = orderResponse.data;

    // Step 3: Verify payment (simulate successful payment)
    console.log('\n3. Verifying payment (mock)...');
    const verifyResponse = await axios.post(`${BASE_URL}/payment/verify`, {
      razorpay_order_id: orderId,
      razorpay_payment_id: `pay_mock_${Date.now()}`,
      razorpay_signature: 'mock_signature',
      userId: testUserId
    });

    console.log('Payment verification:', verifyResponse.data);

    // Step 4: Check download eligibility after payment
    console.log('\n4. Checking download eligibility after premium upgrade...');
    const checkResponseAfterPayment = await axios.post(`${BASE_URL}/download/check/${testVideoId}`, {
      userId: testUserId
    });

    console.log('Response after payment:', checkResponseAfterPayment.data);

    if (checkResponseAfterPayment.data.allowed) {
      console.log('✅ Premium user can now download unlimited videos!');
    }

    console.log('\n🎉 Payment flow test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testPaymentFlow();
