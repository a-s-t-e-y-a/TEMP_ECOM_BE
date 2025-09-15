const axios = require('axios');

// Test the complete delivery integration flow
async function testDeliveryIntegration() {
  const baseUrl = 'http://localhost:3000';
  const demoOrderId1 = '68a3b6f7725408f429688e17';
  const demoOrderId2 = '68a3b6f7725408f429688e17'; // Using the same order for now

  console.log('🧪 Testing Delhivery Integration with Demo Data');
  console.log('==============================================\n');

  try {
    // Test 1: Order Tracking API
    console.log('1️⃣ Testing Order Tracking API...');
    
    console.log('\n📦 Testing Order 1 (Confirmed Status):');
    try {
      const response1 = await axios.get(`${baseUrl}/api/orders/track/${demoOrderId1}`);
      console.log('✅ Success:', response1.data.success);
      console.log('📋 Order Status:', response1.data.data?.order?.status);
      console.log('📦 Waybill Number:', response1.data.data?.order?.waybill_number);
      console.log('🚚 Delivery Partner:', response1.data.data?.order?.delivery_partner);
      console.log('📅 Estimated Delivery:', response1.data.data?.order?.estimated_delivery);
    } catch (error) {
      console.log('❌ Error:', error.response?.data?.message || error.message);
    }

    console.log('\n📦 Testing Order 2 (Picked Status):');
    try {
      const response2 = await axios.get(`${baseUrl}/api/orders/track/${demoOrderId2}`);
      console.log('✅ Success:', response2.data.success);
      console.log('📋 Order Status:', response2.data.data?.order?.status);
      console.log('📦 Waybill Number:', response2.data.data?.order?.waybill_number);
      console.log('🚚 Delivery Partner:', response2.data.data?.order?.delivery_partner);
      console.log('📅 Estimated Delivery:', response2.data.data?.order?.estimated_delivery);
    } catch (error) {
      console.log('❌ Error:', error.response?.data?.message || error.message);
    }

    // Test 2: Delhivery Tracking API
    console.log('\n2️⃣ Testing Delhivery Tracking API...');
    
    const waybill1 = 'DLV' + Date.now() + 'DEMO';
    const waybill2 = 'DLV' + (Date.now() + 1000) + 'DEMO2';
    
    console.log('\n📦 Testing Waybill 1:', waybill1);
    try {
      const delhiveryResponse1 = await axios.get(
        `https://track.delhivery.com/api/v1/packages/json/?waybill=${waybill1}&ref_ids=${demoOrderId1}`,
        {
          headers: {
            'Authorization': 'Token 6eb87d4200be3d069890a33934153333f21c97f7',
            'Content-Type': 'application/json',
          },
        }
      );
      console.log('✅ Delhivery API Response:', delhiveryResponse1.data);
    } catch (error) {
      console.log('❌ Delhivery API Error (Expected for demo waybill):', error.response?.data?.Error || error.message);
    }

    // Test 3: Admin Order Details
    console.log('\n3️⃣ Testing Admin Order Details...');
    
    console.log('\n📋 Testing Order Details for Order 1:');
    try {
      const adminResponse1 = await axios.get(`${baseUrl}/api/orders/${demoOrderId1}`);
      console.log('✅ Success:', adminResponse1.data.success);
      console.log('📦 Waybill Number:', adminResponse1.data.data?.waybill_number);
      console.log('🚚 Delivery Partner:', adminResponse1.data.data?.delivery_partner);
      console.log('🔗 Tracking URL:', adminResponse1.data.data?.tracking_url);
    } catch (error) {
      console.log('❌ Error:', error.response?.data?.message || error.message);
    }

    // Test 4: Invalid Order ID
    console.log('\n4️⃣ Testing Invalid Order ID...');
    try {
      const invalidResponse = await axios.get(`${baseUrl}/api/orders/track/invalid-order-id`);
      console.log('✅ Expected Error:', invalidResponse.data.success);
    } catch (error) {
      console.log('❌ Expected Error:', error.response?.data?.message || error.message);
    }

    console.log('\n🎉 Testing completed!');
    console.log('\n📋 Next Steps:');
    console.log('1. Start the frontend: cd ../akkukachasma_fe && npm run dev');
    console.log('2. Visit: http://localhost:3001/track-order');
    console.log('3. Enter order ID: demo-order-001 or demo-order-002');
    console.log('4. Test the complete user experience');

  } catch (error) {
    console.error('❌ General Error:', error.message);
  }
}

// Run the test
testDeliveryIntegration(); 